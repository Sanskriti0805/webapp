import { useState, useRef, useCallback, useEffect } from 'react';

interface DeepgramWord {
  word: string;
  start: number;
  end: number;
  confidence: number;
  speaker?: number;
}

interface StreamingMessage {
  type: 'transcript' | 'interim' | 'speech_started' | 'utterance_end' | 'speaker_change' | 'error' | 'metadata' | 'connection_opened' | 'connection_closed';
  transcript?: string;
  speaker?: string;
  speakerId?: number;
  confidence?: number;
  timestamp?: number;
  words?: DeepgramWord[];
  is_final?: boolean;
  speech_final?: boolean;
  duration?: number;
  sessionId?: string;
  error?: string;
  metadata?: {
    request_id: string;
    model_info: {
      name: string;
      version: string;
      arch: string;
    };
  };
}

interface ChatMessage {
  id: string;
  speaker: string;
  text: string;
  timestamp: number;
  confidence?: number;
  isInterim?: boolean;
  words?: DeepgramWord[];
}

interface DeepgramMetadata {
  request_id: string;
  model_info: {
    name: string;
    version: string;
    arch: string;
  };
}

interface UseDeepgramStreamingOptions {
  appointmentId?: string; // For analytics tracking
  onSpeechStarted?: () => void;
  onUtteranceEnd?: (message: StreamingMessage) => void;
  onSpeakerChange?: (speaker: string, speakerId?: number) => void;
  onError?: (error: string) => void;
  onMetadata?: (metadata: DeepgramMetadata) => void;
  messageBufferMs?: number; // Time to buffer interim results before creating new message
  enableInterimResults?: boolean;
  minConfidenceThreshold?: number;
}

interface UseDeepgramStreamingReturn {
  isConnected: boolean;
  isRecording: boolean;
  messages: ChatMessage[];
  currentSpeaker: string | null;
  interimText: string;
  error: string | null;
  metadata: DeepgramMetadata | null;
  connectionStatus: 'disconnected' | 'connecting' | 'connected' | 'error';
  speechDetected: boolean;
  recordedAudio: Blob | null;
  deepgramRequestIds: string[]; // For analytics tracking
  startStreaming: () => Promise<void>;
  stopStreaming: () => void;
  clearMessages: () => void;
}

export const useDeepgramStreaming = (
  options: UseDeepgramStreamingOptions = {}
): UseDeepgramStreamingReturn => {
  const {
    appointmentId,
    onSpeechStarted,
    onUtteranceEnd,
    onSpeakerChange,
    onError,
    onMetadata,
    messageBufferMs = 1500,
    enableInterimResults = true,
    minConfidenceThreshold = 0.5
  } = options;

  // State
  const [isConnected, setIsConnected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentSpeaker, setCurrentSpeaker] = useState<string | null>(null);
  const [interimText, setInterimText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<DeepgramMetadata | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [speechDetected, setSpeechDetected] = useState(false);
  const [deepgramRequestIds, setDeepgramRequestIds] = useState<string[]>([]);

  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const interimBufferRef = useRef<{ text: string; speaker: string; timestamp: number } | null>(null);
  const bufferTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const retryCountRef = useRef<number>(0);
  const maxRetries = 3;
  const audioChunksRef = useRef<Blob[]>([]);
  const [recordedAudio, setRecordedAudio] = useState<Blob | null>(null);

  // Enhanced message management with proper buffering
  const addMessage = useCallback((
    speaker: string,
    text: string,
    confidence: number,
    isInterim: boolean = false,
    words?: DeepgramWord[]
  ) => {
    console.log('🔥 addMessage called:', { speaker, text: text.substring(0, 50), isInterim, messagesLength: messages.length });
    const timestamp = Date.now();
    
    if (isInterim && enableInterimResults) {
      // Handle interim results with buffering
      if (interimBufferRef.current?.speaker === speaker) {
        // Update existing interim buffer
        interimBufferRef.current.text = text;
        interimBufferRef.current.timestamp = timestamp;
        setInterimText(text);
      } else {
        // New speaker or first interim result
        interimBufferRef.current = { text, speaker, timestamp };
        setInterimText(text);
      }

      // Clear any existing timeout
      if (bufferTimeoutRef.current) {
        clearTimeout(bufferTimeoutRef.current);
      }

      // Set timeout to finalize interim result if no follow-up comes
      bufferTimeoutRef.current = setTimeout(() => {
        if (interimBufferRef.current && interimBufferRef.current.text.trim()) {
          addMessage(interimBufferRef.current.speaker, interimBufferRef.current.text, confidence, false, words);
          interimBufferRef.current = null;
          setInterimText('');
        }
      }, messageBufferMs);

      return;
    }

    // Clear interim buffer when final result comes
    if (bufferTimeoutRef.current) {
      clearTimeout(bufferTimeoutRef.current);
      bufferTimeoutRef.current = null;
    }
    interimBufferRef.current = null;
    setInterimText('');

    if (!text.trim() || confidence < minConfidenceThreshold) {
      return;
    }

    setMessages(prev => {
      // Check if we should merge with the previous message
      const lastMessage = prev[prev.length - 1];
      const timeDiff = timestamp - (lastMessage?.timestamp || 0);
      
      const shouldMerge = lastMessage &&
        lastMessage.speaker === speaker &&
        timeDiff < 3000 && // 3 second merge window
        !lastMessage.isInterim;

      if (shouldMerge) {
        // Merge with previous message
        const updatedMessages = [...prev];
        updatedMessages[updatedMessages.length - 1] = {
          ...lastMessage,
          text: `${lastMessage.text} ${text}`,
          timestamp,
          confidence: Math.max(lastMessage.confidence || 0, confidence),
          words: [...(lastMessage.words || []), ...(words || [])]
        };
        return updatedMessages;
      }

      // Create new message
      const newMessage: ChatMessage = {
        id: `${timestamp}-${Math.random()}`,
        speaker,
        text,
        timestamp,
        confidence,
        isInterim,
        words
      };

      return [...prev, newMessage];
    });
  }, [enableInterimResults, messageBufferMs, minConfidenceThreshold, messages]);

  // Enhanced streaming with real-time audio processing
  const startStreaming = useCallback(async () => {
    try {
      setError(null);
      setConnectionStatus('connecting');

      // Get user media with optimized settings for speech recognition
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: false, // Preserve speaker characteristics
          autoGainControl: false  // Preserve volume differences
        }
      });

      streamRef.current = stream;

      // Use appointment ID as session ID for proper tracking
     // if (!appointmentId) {
        //throw new Error('Appointment ID is required for streaming');
    //  }
    const appointmentId = "test";

      
      const sessionId = appointmentId;
      sessionIdRef.current = sessionId;
      const eventSource = new EventSource(`/api/transcribe?sessionId=${sessionId}`);
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        console.log('🔗 Connected to Deepgram streaming');
        setIsConnected(true);
        setConnectionStatus('connected');
        setError(null);
        // Reset retry count on successful connection
        retryCountRef.current = 0;
      };

      eventSource.onmessage = (event) => {
        try {
          const data: StreamingMessage = JSON.parse(event.data);
          
          switch (data.type) {
            case 'connection_opened':
              console.log('🔗 Deepgram connection established, starting recording...');
              // Start recording now that connection is ready
              if (mediaRecorderRef.current && !isRecording) {
                mediaRecorderRef.current.start(250); // 250ms chunks for real-time feel
              }
              break;

            case 'speech_started':
              console.log('🎤 Speech started detected');
              setSpeechDetected(true);
              onSpeechStarted?.();
              break;

            case 'utterance_end':
              console.log('🔚 Utterance end detected:', data.transcript);
              setSpeechDetected(false);
              
              if (data.transcript && data.speaker) {
                addMessage(
                  data.speaker,
                  data.transcript,
                  data.confidence || 0,
                  false,
                  data.words
                );
              }
              
              onUtteranceEnd?.(data);
              break;

            case 'interim':
              if (data.transcript && data.speaker) {
                addMessage(
                  data.speaker,
                  data.transcript,
                  data.confidence || 0,
                  true,
                  data.words
                );
              }
              break;

            case 'transcript':
              console.log('📝 Final transcript:', data.transcript, 'Speaker:', data.speaker);
              console.log('📝 Current messages count before adding:', messages.length);
              
              if (data.transcript && data.speaker) {
                addMessage(
                  data.speaker,
                  data.transcript,
                  data.confidence || 0,
                  false,
                  data.words
                );
                console.log('📝 Message added, new count should be:', messages.length + 1);
              } else {
                console.log('❌ Transcript or speaker missing:', { transcript: data.transcript, speaker: data.speaker });
              }
              break;

            case 'speaker_change':
              console.log('👤 Speaker change detected:', data.speaker);
              setCurrentSpeaker(data.speaker || null);
              onSpeakerChange?.(data.speaker || 'Unknown', data.speakerId);
              break;

            case 'metadata':
              if (data.metadata) {
                setMetadata(data.metadata);
                        // Collect request IDs for analytics (optimal: no duplicates)
                        if (data.metadata?.request_id) {
                          setDeepgramRequestIds(prev => {
                            const isDuplicate = prev.includes(data.metadata!.request_id);
                            if (!isDuplicate) {
                              return [...prev, data.metadata!.request_id];
                            }
                            return prev;
                          });
                }
                onMetadata?.(data.metadata);
              }
              break;

            case 'error':
              console.error('❌ Streaming error:', data.error || data.transcript);
              setError(data.error || data.transcript || 'Unknown streaming error');
              onError?.(data.error || data.transcript || 'Unknown streaming error');
              break;
          }
        } catch (parseError) {
          console.error('❌ Failed to parse streaming data:', parseError);
        }
      };

      eventSource.onerror = (error) => {
        console.error('❌ EventSource error:', error);
        retryCountRef.current += 1;
        
        if (retryCountRef.current >= maxRetries) {
          console.error(`❌ Max retries (${maxRetries}) reached. Stopping connection attempts.`);
          setError(`Connection failed after ${maxRetries} attempts. Please try again later.`);
          setConnectionStatus('error');
          onError?.(`Connection failed after ${maxRetries} attempts. Please try again later.`);
          
          // Stop trying to reconnect
          if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
          }
        } else {
          setError(`Connection error occurred (attempt ${retryCountRef.current}/${maxRetries})`);
          setConnectionStatus('error');
          onError?.(`Connection error occurred (attempt ${retryCountRef.current}/${maxRetries})`);
        }
      };

      // Setup MediaRecorder for audio streaming
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = async (event) => {
        if (event.data.size > 0) {
          // Store audio chunks for later playback
          audioChunksRef.current.push(event.data);
          
          try {
            // Send audio data to the API endpoint for processing
            if (!sessionIdRef.current) return;
            const response = await fetch(`/api/transcribe?sessionId=${sessionIdRef.current}`, {
              method: 'PUT',
              body: event.data,
              headers: {
                'Content-Type': 'audio/webm',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'X-Accel-Buffering': 'no'
              },
            });

            if (response.ok) {
              const result = await response.json();
              console.log('🎵 Audio chunk processed:', result.bytesProcessed, 'bytes');
            } else {
              console.error('❌ Failed to send audio chunk:', response.status);
            }
          } catch (error) {
            console.error('❌ Failed to send audio chunk:', error);
          }
        }
      };

      mediaRecorder.onstart = () => {
        console.log('🎙️ Recording started');
        setIsRecording(true);
      };

      mediaRecorder.onstop = () => {
        console.log('🛑 Recording stopped');
        setIsRecording(false);
      };

      mediaRecorder.onerror = (error) => {
        console.error('❌ MediaRecorder error:', error);
        setError('Recording error occurred');
        onError?.('Recording error occurred');
      };

      // Recording will start automatically when Deepgram connection is established
      // via the connection_opened event handler above

    } catch (error) {
      console.error('❌ Failed to start streaming:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      setConnectionStatus('error');
      onError?.(errorMessage);
    }
  }, [addMessage, onSpeechStarted, onUtteranceEnd, onSpeakerChange, onError, onMetadata, isRecording, messages]);

  // Enhanced cleanup
  const stopStreaming = useCallback(() => {
    console.log('🛑 Stopping streaming...');

    // Reset retry count
    retryCountRef.current = 0;

    // Clear timeouts
    if (bufferTimeoutRef.current) {
      clearTimeout(bufferTimeoutRef.current);
      bufferTimeoutRef.current = null;
    }

    // Stop MediaRecorder and create final audio blob
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      
      // Create final audio blob from all chunks
      setTimeout(() => {
        if (audioChunksRef.current.length > 0) {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          setRecordedAudio(audioBlob);
          console.log('📹 Audio recording saved:', audioBlob.size, 'bytes');
        }
      }, 100);
    }

    // Close EventSource
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    // Stop media stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // Reset state
    setIsConnected(false);
    setIsRecording(false);
    setConnectionStatus('disconnected');
    setSpeechDetected(false);
    setCurrentSpeaker(null);
    setInterimText('');
    interimBufferRef.current = null;
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setInterimText('');
    setError(null);
    interimBufferRef.current = null;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopStreaming();
    };
  }, [stopStreaming]);

  return {
    isConnected,
    isRecording,
    messages,
    currentSpeaker,
    interimText,
    error,
    metadata,
    connectionStatus,
    speechDetected,
    recordedAudio,
    deepgramRequestIds,
    startStreaming,
    stopStreaming,
    clearMessages
  };
}; 