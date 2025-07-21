"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownDisplay } from "@/components/ui/markdown-display";
import { MuscleInfoModal } from '@/components/ui/muscle-info-modal';
import { useAppointment } from "@/context/AppointmentContext";
import { useDeepgramStreaming } from "@/hooks/use-deepgram-streaming";
import { generateMedicalReportPDF } from "@/lib/pdf-generator";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import {
    AlertCircle,
    ArrowLeft,
    Download,
    FileText,
    Loader2,
    MessageSquare,
    Mic,
    Sparkles,
    Square,
    Stethoscope,
    User,
    Volume2,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

// Animation variants
const pageVariants = {
  initial: { opacity: 0, y: 20 },
  in: { opacity: 1, y: 0 },
  out: { opacity: 0, y: -20 },
};

const pageTransition = {
  type: "tween" as const,
  ease: "anticipate" as const,
  duration: 0.4,
};

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.3,
    },
  },
};

const messageVariants = {
  hidden: { opacity: 0, x: -20, scale: 0.95 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: {
      duration: 0.3,
    },
  },
  exit: {
    opacity: 0,
    x: 20,
    scale: 0.95,
    transition: {
      duration: 0.2,
    },
  },
};

const buttonHoverVariants = {
  hover: {
    scale: 1.02,
    transition: {
      duration: 0.2,
    },
  },
  tap: {
    scale: 0.98,
    transition: {
      duration: 0.1,
    },
  },
};

interface ConsultationPageProps {
  params: Promise<{ id: string }>;
}

interface Appointment {
  id: string;
  patientName: string;
  time: string;
  date: string;
  status: "completed" | "scheduled" | "in-progress";
  type: "past" | "upcoming";
  duration?: string;
  hasRecording?: boolean;
  hasReport?: boolean;
}

interface QuestionCategory {
  id: string;
  category: string;
  questions: string[];
}

export default function EnhancedConsultationPage({
  params,
}: ConsultationPageProps) {
  const { appointment, setAppointment } = useAppointment();
  const [isValidating, setIsValidating] = useState(true);
  const [summary, setSummary] = useState<string>("");
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<
    QuestionCategory[]
  >([]);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [consultationEnded, setConsultationEnded] = useState(false);
  const [currentAudioTime, setCurrentAudioTime] = useState<number>(0);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [consultationStartTime, setConsultationStartTime] = useState<
    number | null
  >(null);
  const [currentPlayingMessageId, setCurrentPlayingMessageId] = useState<
    string | null
  >(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const [autoScrollEnabled, setAutoScrollEnabled] = useState(true);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [muscleEntities, setMuscleEntities] = useState<any[]>([]);
  const [awsEntities, setAwsEntities] = useState<any[]>([]);
  const [muscleTerms, setMuscleTerms] = useState<string[]>([]);
  const [qdrantResults, setQdrantResults] = useState<any[]>([]);
  const [muscleInfoModalOpen, setMuscleInfoModalOpen] = useState(false);
  const [selectedMuscleName, setSelectedMuscleName] = useState<string | null>(null);
  const [selectedMuscleData, setSelectedMuscleData] = useState<any>(null);

  const [recordingState, setRecordingState] = useState<
    "stopped" | "recording" | "paused"
  >("stopped");

  const {
    isRecording,
    connectionStatus,
    messages,
    currentSpeaker,
    interimText,
    speechDetected,
    metadata,
    error: streamingError,
    recordedAudio,
    startStreaming,
    stopStreaming,
    clearMessages,
  } = useDeepgramStreaming({
    onSpeechStarted: () => {
      console.log("🎤 Speech detection started");
    },
    onUtteranceEnd: (data) => {
      console.log("🔚 Utterance ended:", data.transcript);
    },
    onSpeakerChange: (speaker, speakerId) => {
      console.log("👤 Speaker changed to:", speaker, "ID:", speakerId);
    },
    onError: (error) => {
      console.error("❌ Streaming error:", error);
    },
    onMetadata: (meta) => {
      console.log("📊 Received metadata:", meta);
    },
    messageBufferMs: 4500,
    enableInterimResults: true,
    minConfidenceThreshold: 0.6,
  });

  const generateQuestions = useCallback(
    async (
      finalMessages?: Array<{
        id: string;
        speaker: string;
        text: string;
        timestamp: number;
        isInterim?: boolean;
        confidence?: number;
      }>
    ) => {
      if (isGeneratingQuestions) return;

      // Use provided finalMessages (should always be provided now)
      if (!finalMessages || finalMessages.length === 0) return;

      setIsGeneratingQuestions(true);
      try {
        const conversationText = finalMessages
          .map((msg) => `${msg.speaker}: ${msg.text}`)
          .join("\n");

        const response = await fetch("/api/generate-questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transcript: conversationText }),
        });

        if (response.ok) {
          const data = await response.json();
          setSuggestedQuestions(data.questions || []);
        }
      } catch (error) {
        console.error("Error generating questions:", error);
      } finally {
        setIsGeneratingQuestions(false);
      }
    },
    [isGeneratingQuestions]
  ); // Keep only isGeneratingQuestions as dependency

  const initializeAudio = useCallback(() => {
    if (!recordedAudio || audioRef.current) return;

    console.log("🎵 Initializing audio...", recordedAudio.size, "bytes");

    // Create audio element with proper MIME type
    const audioUrl = URL.createObjectURL(recordedAudio);
    const audio = new Audio();
    audioRef.current = audio;

    // Set preload to metadata to help with WebM seeking
    audio.preload = "metadata";

    // Set up event listeners
    audio.onloadedmetadata = () => {
      const duration = audio.duration;
      console.log("🎵 Audio metadata loaded, duration:", duration);

      if (duration && isFinite(duration) && duration > 0) {
        setAudioDuration(duration);
        console.log("🎵 Valid duration set:", duration);
      } else {
        console.log("🎵 Invalid duration, trying to estimate...");
        // For WebM files, duration might not be available immediately
        // Calculate estimated duration based on conversation time
        if (consultationStartTime && messages.length > 0) {
          const lastMessage = messages[messages.length - 1];
          const conversationDuration =
            (lastMessage.timestamp - consultationStartTime) / 1000;
          setAudioDuration(conversationDuration + 10); // Add 10 seconds buffer
          console.log(
            "🎵 Estimated duration from conversation:",
            conversationDuration + 10
          );
        } else {
          // Fallback to file size estimation
          const estimatedDuration = recordedAudio.size / (16000 * 2);
          setAudioDuration(estimatedDuration);
          console.log(
            "🎵 Estimated duration from file size:",
            estimatedDuration
          );
        }
      }
    };

    audio.oncanplaythrough = () => {
      console.log("🎵 Audio can play through - seeking should work now");
      // This is when seeking becomes reliable for WebM files
    };

    audio.onloadeddata = () => {
      console.log("🎵 Audio data loaded, readyState:", audio.readyState);
    };

    audio.ontimeupdate = () => {
      const currentTime = audio.currentTime || 0;
      setCurrentAudioTime(currentTime);
      // Message highlighting is now handled by the useEffect above
    };

    audio.onended = () => {
      setCurrentAudioTime(0);
      setCurrentPlayingMessageId(null);
      setIsAudioPlaying(false);
      console.log("🎵 Audio playback ended");
    };

    audio.onerror = (e) => {
      console.error("🎵 Audio error:", e);
    };

    audio.ondurationchange = () => {
      const duration = audio.duration;
      console.log("🎵 Duration changed:", duration);
      if (duration && isFinite(duration) && duration > 0) {
        setAudioDuration(duration);
      }
    };

    // Set source and load
    audio.src = audioUrl;
    audio.load();

    // For WebM files, we need to ensure the audio is properly initialized
    // before seeking works reliably
    const ensureInitialized = () => {
      if (audio.readyState >= 2) {
        // HAVE_CURRENT_DATA
        console.log("🎵 Audio ready for seeking");
      } else {
        console.log("🎵 Audio not ready yet, waiting...");
        setTimeout(ensureInitialized, 100);
      }
    };

    // Start checking readiness
    setTimeout(ensureInitialized, 100);

    // Cleanup function
    return () => {
      URL.revokeObjectURL(audioUrl);
    };
  }, [recordedAudio, consultationStartTime, messages]);

  // Track final messages count to avoid unnecessary question generation
  const finalMessagesRef = useRef<number>(0);
  const questionGenerationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-generate questions when final messages change (debounced)
  useEffect(() => {
    const finalMessages = messages.filter((msg) => !msg.isInterim);
    const finalMessagesCount = finalMessages.length;

    console.log(
      "📝 Messages updated - Total:",
      messages.length,
      "Final:",
      finalMessagesCount,
      "Previous Final:",
      finalMessagesRef.current
    );

    // Only generate questions if we have new final messages
    if (
      finalMessagesCount > finalMessagesRef.current &&
      finalMessagesCount > 3 &&
      finalMessagesCount % 3 === 0
    ) {
      // Less frequent generation (every 3 messages instead of 2)

      // Clear existing timeout
      if (questionGenerationTimeoutRef.current) {
        clearTimeout(questionGenerationTimeoutRef.current);
      }

      // Debounce the question generation by 2 seconds
      questionGenerationTimeoutRef.current = setTimeout(() => {
        console.log(
          "🤖 Generating questions for",
          finalMessagesCount,
          "final messages"
        );
        generateQuestions(finalMessages);
        finalMessagesRef.current = finalMessagesCount;
      }, 2000);
    }

    // Cleanup timeout on unmount
    return () => {
      if (questionGenerationTimeoutRef.current) {
        clearTimeout(questionGenerationTimeoutRef.current);
      }
    };
  }, [messages]); // Only depend on messages, generateQuestions is now stable

  // Handle message highlighting based on current audio time
  useEffect(() => {
    if (!consultationStartTime || !messages.length || !audioRef.current) return;

    const updatePlayingMessage = () => {
      const currentTime = audioRef.current?.currentTime || 0;
      // Add 6 second buffer to match the seek behavior
      const currentRelativeTime = currentTime + 6.0;

      // Sort messages by timestamp
      const sortedMessages = [...messages].sort(
        (a, b) => a.timestamp - b.timestamp
      );

      // Find the active message based on current time
      let activeMessage = null;

      // First, try to find a message that exactly matches or is very close to current time
      for (let i = 0; i < sortedMessages.length; i++) {
        const message = sortedMessages[i];
        const messageTime = (message.timestamp - consultationStartTime) / 1000;
        const nextMessage = sortedMessages[i + 1];
        const nextMessageTime = nextMessage
          ? (nextMessage.timestamp - consultationStartTime) / 1000
          : messageTime + 5; // Default 5 second window for last message

        // Check if current time falls within this message's time window
        // Use a smaller buffer for more precise matching
        if (
          messageTime <= currentRelativeTime &&
          currentRelativeTime < nextMessageTime
        ) {
          activeMessage = message;
          break;
        }
      }

      // If no exact match, find the closest preceding message
      if (!activeMessage && sortedMessages.length > 0) {
        for (let i = sortedMessages.length - 1; i >= 0; i--) {
          const message = sortedMessages[i];
          const messageTime =
            (message.timestamp - consultationStartTime) / 1000;
          if (messageTime <= currentRelativeTime) {
            activeMessage = message;
            break;
          }
        }
      }

      if (activeMessage && activeMessage.id !== currentPlayingMessageId) {
        console.log(
          `🎯 Highlighting message: ${activeMessage.speaker} at ${(
            (activeMessage.timestamp - consultationStartTime) /
            1000
          ).toFixed(2)}s (audio: ${currentTime.toFixed(
            2
          )}s, adjusted: ${currentRelativeTime.toFixed(2)}s)`
        );
        setCurrentPlayingMessageId(activeMessage.id);

        // Auto-scroll only if enabled and user isn't manually scrolling
        if (autoScrollEnabled && !isUserScrolling) {
          const messageElement = document.getElementById(
            `message-${activeMessage.id}`
          );
          if (messageElement && messagesContainerRef.current) {
            messageElement.scrollIntoView({
              behavior: "smooth",
              block: "center",
              inline: "nearest",
            });
          }
        }
      }
    };

    // Set up interval to check current playing message
    const interval = setInterval(updatePlayingMessage, 500);
    return () => clearInterval(interval);
  }, [
    consultationStartTime,
    messages,
    currentPlayingMessageId,
    autoScrollEnabled,
    isUserScrolling,
  ]);

  // Initialize audio when recording becomes available
  useEffect(() => {
    if (recordedAudio) {
      console.log("🎵 Audio available, initializing...");
      // Initialize audio immediately when available
      setTimeout(() => {
        initializeAudio();
      }, 100);
    }
  }, [recordedAudio, initializeAudio]);

  // Clean up audio when component unmounts
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const validateAppointment = async () => {
      setIsValidating(true);
      // No API call fallback; just check if appointment exists in context
      setIsValidating(false);
    };
    validateAppointment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, appointment]);
  
  // Fetch awsEntities and muscleTerms from API when messages change
  useEffect(() => {
    if (!messages.length) return;
    const transcriptText = messages.map(m => m.text).join(' ');
    fetch('/api/highlight-muscles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: transcriptText }),
    })
      .then(res => res.json())
      .then(data => {
        setAwsEntities(data.awsEntities || []);
        setMuscleTerms(data.muscleTerms || []);
        setQdrantResults(data.goodMatches || []); // Use goodMatches instead of qdrantResults
      });
  }, [messages]);

  // Highlight text using awsEntities and muscleTerms
  const highlightText = (text: string, awsEntities: any[] = [], muscleTerms: string[] = []) => {
    console.log('🔍 highlightText called with:', { text: text.substring(0, 50) + '...', awsEntities: awsEntities.length, muscleTerms });
    
    const awsTerms = awsEntities.map(e => e.Text.toLowerCase());
    const allTerms = [...new Set([...awsTerms, ...muscleTerms.map(m => m.toLowerCase())])];
    
    console.log('🔍 All terms to highlight:', allTerms);
    
    if (allTerms.length === 0) return text;
    const pattern = allTerms
      .map(term => term.replace(/\s+/g, "\\s+"))
      .join("|");
    const regex = new RegExp(`\\b(${pattern})\\b`, "gi");
    // Replace with <span> for highlighting
    const parts = text.split(regex);
    
    console.log('🔍 Text parts after splitting:', parts);
    
    return parts?.map((part, i) => {
      if(!part) return null;
      const lowerPart = part.toLowerCase();
      console.log(`🔍 Processing part ${i}: "${part}" (lower: "${lowerPart}")`);
      
      if (allTerms.includes(lowerPart)) {
        // If this is a muscle term, make it clickable
        const isMuscle = muscleTerms.map(m => m.toLowerCase()).includes(lowerPart);
        console.log(`🔍 Term "${part}" is muscle: ${isMuscle}`);
        
        if (isMuscle) {
          console.log(`🔍 Creating clickable span for muscle: "${part}"`);
          return (
            <span
              key={i}
              className="bg-yellow-200 font-bold cursor-pointer underline decoration-dotted hover:bg-yellow-300 transition-colors"
              title="Click for muscle info"
              onClick={() => {
                console.log('🖱️ Clicked on muscle term:', part);
                handleMuscleClick(part);
              }}
            >
              {part}
            </span>
          );
        } else {
          // Non-muscle term, just highlight
          console.log(`🔍 Creating non-clickable highlight for: "${part}"`);
          return (
            <span key={i} className="bg-yellow-200 font-bold">{part}</span>
          );
        }
      }
      return part;
    });
  };

  const startConsultation = async () => {
    if (recordingState === "paused") {
      console.log("▶️ Resuming consultation...");
      setRecordingState("recording");
      await startStreaming();
    } else {
      console.log(
        "▶️ Starting new consultation with enhanced Deepgram streaming..."
      );
      // Only set start time for completely new consultations
      if (!consultationStartTime) {
        setConsultationStartTime(Date.now());
      }
      setConsultationEnded(false);
      setRecordingState("recording");
      await startStreaming();
    }
  };

  const pauseRecording = () => {
    console.log("⏸️ Pausing recording...");
    setRecordingState("paused");
    stopStreaming(); // Deepgram doesn't support pause, so we stop
  };

  const stopRecording = () => {
    console.log("⏹️ Stopping recording permanently...");
    setRecordingState("stopped");
    stopStreaming();
    // Mark consultation as ended for recording purposes
    setConsultationEnded(true);
  };

  const endConsultation = async () => {
    console.log("⏹️ Ending consultation...");
    setConsultationEnded(true);
    setRecordingState("stopped");
    stopStreaming();

    // Generate final summary
    if (messages.length > 0) {
      await generateSummary();
    }
  };

  const downloadAudio = () => {
    if (!recordedAudio) return;

    const url = URL.createObjectURL(recordedAudio);
    const a = document.createElement("a");
    a.href = url;
    a.download = `consultation-audio-${appointment?.patientName}-${
      new Date().toISOString().split("T")[0]
    }.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const playAudio = useCallback(() => {
    if (!recordedAudio) {
      console.log("🎵 No recorded audio to play");
      return;
    }

    if (!audioRef.current) {
      console.log("🎵 Initializing audio for playback");
      initializeAudio();
      // Wait a bit for initialization then try again
      setTimeout(() => playAudio(), 200);
      return;
    }

    const audio = audioRef.current;
    if (audio.readyState < 2) {
      console.log("🎵 Audio not ready for playback, waiting...");
      audio.addEventListener(
        "loadeddata",
        () => {
          audio.play().catch((e) => console.error("🎵 Play error:", e));
        },
        { once: true }
      );
      return;
    }

    console.log("🎵 Playing audio");
    audio.play().catch((e) => console.error("🎵 Play error:", e));

    // The ontimeupdate handler will automatically set the correct playing message
  }, [recordedAudio, initializeAudio]);

  const seekToTime = useCallback(
    (time: number) => {
      console.log(`🔍 seekToTime called with: ${time}`);

      if (!audioRef.current) {
        console.log("🔍 No audio ref, initializing...");
        initializeAudio();
        // Wait for initialization and try again
        setTimeout(() => seekToTime(time), 200);
        return;
      }

      const audio = audioRef.current;

      // Wait for audio to be ready - for WebM files, we need more data loaded
      if (audio.readyState < 3) {
        // HAVE_FUTURE_DATA - better for WebM seeking
        console.log(
          `🔍 Audio not ready for seeking (readyState: ${audio.readyState}), waiting...`
        );

        const waitForReady = () => {
          if (audio.readyState >= 3) {
            seekToTime(time);
          } else {
            // Try different events based on readyState
            if (audio.readyState < 2) {
              audio.addEventListener("loadeddata", waitForReady, {
                once: true,
              });
            } else {
              audio.addEventListener("canplay", waitForReady, { once: true });
            }
          }
        };

        waitForReady();
        return;
      }

      let seekTime = time;

      // If time looks like a timestamp (large number), convert to relative time
      if (time > 1000000000000 && consultationStartTime) {
        // This is a timestamp, convert to relative seconds
        seekTime = Math.max(0, (time - consultationStartTime) / 1000);
        console.log(
          `🔍 Converting timestamp ${new Date(
            time
          ).toLocaleTimeString()} to relative time: ${seekTime.toFixed(2)}s`
        );
      } else {
        // This is already relative time in seconds
        console.log(`🔍 Using relative time directly: ${seekTime.toFixed(2)}s`);
      }

      // Add a 6 second buffer to provide context before the message
      const bufferedTime = Math.max(0, seekTime - 6.0); // Go back 6 seconds for context

      // Ensure we don't seek beyond audio duration
      const maxTime = audio.duration || 0;
      const adjustedTime = Math.min(bufferedTime, maxTime);

      console.log(
        `🔍 Seeking to: ${seekTime.toFixed(2)}s → ${adjustedTime.toFixed(
          2
        )}s (buffered -6.0s, max: ${maxTime.toFixed(2)}s)`
      );

      try {
        // For WebM files, seeking can be unreliable on first attempt
        // Try a more robust approach
        const performSeek = () => {
          audio.currentTime = adjustedTime;
          setCurrentAudioTime(adjustedTime);
        };

        // If this is the first time seeking or audio hasn't been played yet
        if (audio.currentTime === 0 && audio.paused) {
          console.log("🔍 First seek - starting playback first");
          // Start playing first, then seek after a short delay
          audio
            .play()
            .then(() => {
              setTimeout(() => {
                performSeek();
              }, 100);
            })
            .catch((e) => {
              console.error("🔍 Play error:", e);
              // Try seeking anyway
              performSeek();
            });
        } else {
          // Normal seek operation
          performSeek();

          // Auto-play if not already playing
          if (audio.paused) {
            audio.play().catch((e) => console.error("🔍 Play error:", e));
          }
        }
      } catch (error) {
        console.error("🔍 Seek error:", error);
        // Fallback: try playing first, then seeking
        if (audio.paused) {
          audio
            .play()
            .then(() => {
              setTimeout(() => {
                try {
                  audio.currentTime = adjustedTime;
                  setCurrentAudioTime(adjustedTime);
                } catch (fallbackError) {
                  console.error("🔍 Fallback seek error:", fallbackError);
                }
              }, 200);
            })
            .catch(console.error);
        }
      }
    },
    [consultationStartTime, initializeAudio]
  );

  const pauseAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      // Clear the playing message when paused
      setCurrentPlayingMessageId(null);
    }
  };

  const generateSummary = async () => {
    if (!messages.length) return;

    setIsGeneratingSummary(true);
    try {
      const conversationText = messages
        .map((msg) => `${msg.speaker}: ${msg.text}`)
        .join("\n");

      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: conversationText,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setSummary(data.summary);
      }
    } catch (error) {
      console.error("Error generating summary:", error);
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const downloadTranscript = () => {
    const transcript = messages
      .map((msg) => {
        const timestamp = new Date(msg.timestamp).toLocaleTimeString();
        return `[${timestamp}] ${msg.speaker}: ${msg.text}`;
      })
      .join("\n\n");

    const blob = new Blob([transcript], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `consultation-transcript-${appointment?.patientName}-${
      new Date().toISOString().split("T")[0]
    }.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Handler for muscle click
  const handleMuscleClick = (muscleName: string) => {
    console.log('🖱️ Muscle clicked:', muscleName);
    console.log('🟢 QdrantResults:', qdrantResults);

    const normalize = (str: string) =>
      str.toLowerCase().replace(/muscle(s)?/g, '').trim();

    const muscleData = qdrantResults.find(result => {
      const qName = normalize(result.muscle_name || '');
      const mName = normalize(muscleName || '');
      return qName === mName || qName.includes(mName) || mName.includes(qName);
    });

    console.log('🟢 Found muscle data:', muscleData);

    setSelectedMuscleName(muscleName);
    setSelectedMuscleData(muscleData);
    setMuscleInfoModalOpen(true);
  };

  // Debug modal state changes
  useEffect(() => {
    console.log('🔍 Modal state changed - open:', muscleInfoModalOpen, 'selectedMuscleName:', selectedMuscleName);
  }, [muscleInfoModalOpen, selectedMuscleName]);

  if (isValidating) {
    return (
      <motion.div
        className="flex items-center justify-center min-h-screen"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <Loader2 className="h-8 w-8 animate-spin" />
      </motion.div>
    );
  }
  console.log("appointment",appointment)

  if (!appointment) {
    return (
      <motion.div
        className="flex items-center justify-center min-h-screen"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <motion.div
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          </motion.div>
          <h2 className="text-xl font-semibold mb-2">Appointment Not Found</h2>
          <p className="text-gray-600 mb-4">
            The requested appointment could not be found.
          </p>
          <Link href="/dashboard/appointments">
            <motion.div
              variants={buttonHoverVariants}
              whileHover="hover"
              whileTap="tap"
            >
              <Button>Back to Appointments</Button>
            </motion.div>
          </Link>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="py-8 space-y-8"
      variants={pageVariants}
      initial="initial"
      animate="in"
      exit="out"
      transition={pageTransition}
    >
      {/* Header */}
      <motion.div
        className="flex items-center justify-between"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        {/* Desktop Layout - Single Row */}
        <div className="hidden lg:flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/dashboard/appointments">
            <motion.div
              variants={buttonHoverVariants}
              whileHover="hover"
              whileTap="tap"
            >
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </motion.div>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">
              Consultation with {appointment.patientName}
            </h1>
            <p className="text-gray-600">
              {appointment.date} at {appointment.time}
            </p>
          </div>
        </div>

          <div className="flex items-center space-x-6">
            {/* Live Session Statistics */}
            <div className="flex items-center space-x-4">
              {/* Connection Status */}
              <div className="flex items-center space-x-2">
                <div
                  className={cn(
                    "w-2 h-2 rounded-full",
                    connectionStatus === "connected"
                      ? "bg-green-500"
                      : connectionStatus === "connecting"
                      ? "bg-yellow-500"
                      : connectionStatus === "error"
                      ? "bg-red-500"
                      : "bg-gray-400"
                  )}
                />
                <span className="text-sm font-medium">
                  {connectionStatus.charAt(0).toUpperCase() +
                    connectionStatus.slice(1)}
                </span>
                {speechDetected && (
                  <span className="text-blue-600 flex items-center text-xs">
                    <Volume2 className="h-3 w-3 mr-1" />
                    Speech
                  </span>
                )}
              </div>

              {/* Quick Stats */}
              <div className="flex items-center space-x-3 text-sm">
                <div className="flex items-center space-x-1">
                  <MessageSquare className="h-4 w-4 text-blue-600" />
                  <span className="font-medium">{messages.length}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <User className="h-4 w-4 text-green-600" />
                  <span className="font-medium">
                    {[...new Set(messages.map((m) => m.speaker))].length}
                  </span>
                </div>
                {messages.length > 0 && (
                  <div className="text-xs text-gray-500">
                    {Math.round(
                      (messages.reduce(
                        (acc, msg) => acc + (msg.confidence || 0),
                        0
                      ) /
                        messages.length) *
                        100
                    )}
                    % conf
                  </div>
                )}
              </div>
            </div>

            {/* Status Badges */}
        <div className="flex items-center space-x-2">
          <Badge
            variant={
              appointment.status === "completed" ? "default" : "secondary"
            }
          >
            {appointment.status}
          </Badge>
          {connectionStatus === "connected" && (
            <Badge variant="default" className="bg-green-500">
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    <span>Live</span>
                  </div>
                </Badge>
              )}
              {/* Debug button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  console.log('🧪 Test button clicked');
                  handleMuscleClick('trapezius');
                }}
                className="text-xs"
              >
                Test Modal
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile Layout - Two Rows */}
        <div className="lg:hidden space-y-3">
          {/* Top Row - Navigation and Title */}
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3 flex-1 min-w-0">
              <Link href="/dashboard/appointments">
                <motion.div
                  variants={buttonHoverVariants}
                  whileHover="hover"
                  whileTap="tap"
                >
                  <Button variant="ghost" size="sm" className="shrink-0">
                    <ArrowLeft className="h-4 w-4 mr-1" />
                    <span className="hidden sm:inline">Back</span>
                  </Button>
                </motion.div>
              </Link>
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-bold leading-tight">
                  Consultation with {appointment.patientName}
                </h1>
                <p className="text-gray-600 text-sm mt-1">
                  {appointment.date} at {appointment.time}
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Row - Stats and Mobile Badges */}
          <div className="flex items-center justify-between gap-4">
            {/* Live Session Statistics */}
            <div className="flex items-center space-x-3 flex-1 min-w-0">
              {/* Connection Status */}
              <div className="flex items-center space-x-2">
                <div
                  className={cn(
                    "w-2 h-2 rounded-full",
                    connectionStatus === "connected"
                      ? "bg-green-500"
                      : connectionStatus === "connecting"
                      ? "bg-yellow-500"
                      : connectionStatus === "error"
                      ? "bg-red-500"
                      : "bg-gray-400"
                  )}
                />
                <span className="text-sm font-medium">
                  {connectionStatus.charAt(0).toUpperCase() +
                    connectionStatus.slice(1)}
                </span>
                {speechDetected && (
                  <span className="text-blue-600 flex items-center text-xs">
                    <Volume2 className="h-3 w-3 mr-1" />
                    <span className="hidden sm:inline">Speech</span>
                  </span>
                )}
              </div>

              {/* Quick Stats */}
              <div className="flex items-center space-x-2 text-sm">
                <div className="flex items-center space-x-1">
                  <MessageSquare className="h-4 w-4 text-blue-600" />
                  <span className="font-medium">{messages.length}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <User className="h-4 w-4 text-green-600" />
                  <span className="font-medium">
                    {[...new Set(messages.map((m) => m.speaker))].length}
                  </span>
                </div>
                {messages.length > 0 && (
                  <div className="text-xs text-gray-500">
                    {Math.round(
                      (messages.reduce(
                        (acc, msg) => acc + (msg.confidence || 0),
                        0
                      ) /
                        messages.length) *
                        100
                    )}
                    %
                  </div>
                )}
              </div>
            </div>

            {/* Status Badges - Mobile */}
            <div className="flex items-center space-x-2 shrink-0">
              <Badge
                variant={
                  appointment.status === "completed" ? "default" : "secondary"
                }
                className="text-xs"
              >
                {appointment.status}
              </Badge>
              {connectionStatus === "connected" && (
                <Badge variant="default" className="bg-green-500 text-xs">
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    <span>●</span>
              </div>
            </Badge>
          )}
        </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-3 gap-4">
        {/* Main Chat Area */}
        <div className="col-span-2 grid gap-4">
          {/* Enhanced Messages Display */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Mic className="h-5 w-5" />
                <span>Real-time Transcription</span>
                {speechDetected && (
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                  <div className="flex items-center gap-2 sm:gap-3">
                    {/* Recording Control Button - Mutually Exclusive */}
                    <motion.div
                      variants={buttonHoverVariants}
                      whileHover="hover"
                      whileTap="tap"
                      className="flex-1 sm:flex-none"
                    >
                      <Button
                        onClick={
                          recordingState === "stopped"
                            ? startConsultation
                            : recordingState === "recording"
                            ? pauseRecording
                            : recordingState === "paused"
                            ? startConsultation
                            : startConsultation
                        }
                        disabled={connectionStatus === "connecting"}
                        variant={
                          recordingState === "recording"
                            ? "secondary"
                            : "default"
                        }
                        size="lg"
                        className="w-full sm:w-auto min-h-[48px]"
                      >
                        {connectionStatus === "connecting" ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : recordingState === "recording" ? (
                          <Square className="h-4 w-4 mr-2" />
                        ) : (
                          <Mic className="h-4 w-4 mr-2" />
                        )}
                        {connectionStatus === "connecting"
                          ? "Connecting..."
                          : recordingState === "recording"
                          ? "Pause"
                          : recordingState === "paused"
                          ? "Resume"
                          : "Start"}
                      </Button>
                    </motion.div>

                    {/* End Consultation Button - Only show when recording has started */}
                    {recordingState !== "stopped" && (
                      <motion.div
                        variants={buttonHoverVariants}
                        whileHover="hover"
                        whileTap="tap"
                        className="flex-1 sm:flex-none"
                      >
                        <Button
                          onClick={endConsultation}
                          disabled={!consultationStartTime}
                          variant="destructive"
                          size="lg"
                          className="w-full sm:w-auto min-h-[48px]"
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          <span className="hidden sm:inline">
                            End Consultation
                          </span>
                          <span className="sm:hidden">End</span>
                        </Button>
                      </motion.div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {currentSpeaker && (
                      <Badge
                        variant="outline"
                        className="animate-pulse text-xs"
                      >
                        <span className="hidden sm:inline">Speaking: </span>
                        {currentSpeaker}
                      </Badge>
                    )}

                    {metadata && (
                      <Badge variant="secondary" className="text-xs">
                        <span className="hidden sm:inline">
                          {metadata.model_info?.name} •{" "}
                          {metadata.model_info?.version}
                        </span>
                        <span className="sm:hidden">
                          {metadata.model_info?.name || "Nova-2"}
                        </span>
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3">
                  <motion.div
                      variants={buttonHoverVariants}
                      whileHover="hover"
                      whileTap="tap"
                    className="flex-1 sm:flex-none"
                    >
                      <Button
                        onClick={generateSummary}
                        disabled={isGeneratingSummary}
                        size="sm"
                        variant="outline"
                      >
                        {isGeneratingSummary ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Sparkles className="h-4 w-4 mr-2" />
                        )}
                        AI Summary
                      </Button>
                    </motion.div>
                </div>

              {/* Audio Control Bar - Show when audio is available */}
              {recordedAudio && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <Volume2 className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium">
                        Audio Playback
                      </span>
                    </div>
                    <div className="text-xs text-gray-500">
                      {isNaN(currentAudioTime)
                        ? "0:00"
                        : `${Math.floor(currentAudioTime / 60)}:${String(
                            Math.floor(currentAudioTime % 60)
                          ).padStart(2, "0")}`}{" "}
                      /{" "}
                      {isNaN(audioDuration) || !isFinite(audioDuration)
                        ? "0:00"
                        : `${Math.floor(audioDuration / 60)}:${String(
                            Math.floor(audioDuration % 60)
                          ).padStart(2, "0")}`}
                    </div>
                  </div>

                  {/* Audio Progress Bar */}
                  <div
                    className="w-full bg-gray-200 rounded-full h-2 cursor-pointer mb-3"
                    onClick={(e) => {
                      if (audioRef.current && audioDuration > 0) {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const clickX = e.clientX - rect.left;
                        const percentage = clickX / rect.width;
                        const newTime = percentage * audioDuration;
                        seekToTime(newTime);
                      }
                    }}
                  >
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${
                          audioDuration > 0
                            ? (currentAudioTime / audioDuration) * 100
                            : 0
                        }%`,
                      }}
                    ></div>
                  </div>

                  {/* Audio Controls */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <motion.div
                        variants={buttonHoverVariants}
                        whileHover="hover"
                        whileTap="tap"
                      >
                        <Button onClick={playAudio} variant="outline" size="sm">
                          <Volume2 className="h-4 w-4 mr-2" />
                          Play
                        </Button>
                      </motion.div>
                      <motion.div
                        variants={buttonHoverVariants}
                        whileHover="hover"
                        whileTap="tap"
                      >
                        <Button
                          onClick={pauseAudio}
                          variant="outline"
                          size="sm"
                        >
                          <Square className="h-4 w-4 mr-2" />
                          Pause
                        </Button>
                      </motion.div>
                    </div>
                    <motion.div
                      variants={buttonHoverVariants}
                      whileHover="hover"
                      whileTap="tap"
                    >
                      <Button
                        onClick={downloadAudio}
                        variant="outline"
                        size="sm"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </motion.div>
                  </div>

                  <p className="text-xs text-gray-500 text-center mt-2">
                    Click any message below to jump to that moment, or use the
                    progress bar above
                  </p>
                </div>
              )}
              {/* Group consecutive messages by speaker */}
              {(() => {
                type Message = typeof messages[number];
                type Group = { speaker: string; messages: Message[] };
                const groupedMessages: Group[] = [];
                let lastSpeaker: string | null = null;
                let currentGroup: Group | null = null;
                messages.forEach((msg: Message) => {
                  if (msg.speaker !== lastSpeaker) {
                    if (currentGroup) groupedMessages.push(currentGroup);
                    currentGroup = { speaker: msg.speaker, messages: [msg] };
                    lastSpeaker = msg.speaker;
                  } else if (currentGroup) {
                    currentGroup.messages.push(msg);
                  }
                });
                if (currentGroup) groupedMessages.push(currentGroup);
                return (
                  <div
                    ref={messagesContainerRef}
                    className="space-y-4 max-h-96 overflow-y-auto"
                    onScroll={() => {
                      if (!isUserScrolling) {
                        setIsUserScrolling(true);
                        setAutoScrollEnabled(false);
                      }
                    }}
                    onMouseEnter={() => {
                      setIsUserScrolling(true);
                      setAutoScrollEnabled(false);
                    }}
                    onMouseLeave={() => {
                      setIsUserScrolling(false);
                      setAutoScrollEnabled(true);
                    }}
                  >
                    {groupedMessages.map((group: Group, groupIdx: number) => {
                      const relativeTime = consultationStartTime
                        ? (group.messages[0].timestamp - consultationStartTime) / 1000
                        : 0;
                      const isCurrentlyPlaying = group.messages.some(
                        (msg: Message) => currentPlayingMessageId === msg.id
                      );
                      return (
                        <div
                          key={group.messages[0].id}
                          id={`message-${group.messages[0].id}`}
                          className={cn(
                            "group relative mb-4 transition-all duration-300"
                          )}
                          onClick={() => {
                            const firstMsg = group.messages[0];
                            console.log(
                              `🎵 Message clicked - Speaker: ${
                                firstMsg.speaker
                              }, Text: "${firstMsg.text.substring(
                                0,
                                30
                              )}...", relativeTime: ${relativeTime}s, timestamp: ${
                                firstMsg.timestamp
                              }, consultationStart: ${consultationStartTime}`
                            );
                            if (recordedAudio) {
                              setCurrentPlayingMessageId(group.messages[0].id);
                              seekToTime(relativeTime);
                            } else {
                              console.log("🎵 No recorded audio available");
                            }
                          }}
                        >
                          <div
                            className={cn(
                              "flex items-start gap-3",
                              group.speaker === "Patient" && "flex-row-reverse"
                            )}
                          >
                            {/* Avatar */}
                            <motion.div
                              className={cn(
                                "flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center shadow-sm",
                                group.speaker === "Doctor"
                                  ? "bg-gradient-to-br from-blue-500 to-blue-600"
                                  : group.speaker === "Patient"
                                  ? "bg-gradient-to-br from-green-500 to-green-600"
                                  : "bg-gradient-to-br from-gray-400 to-gray-500"
                              )}
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ delay: 0.1 }}
                            >
                              {group.speaker === "Doctor" ? (
                                <Stethoscope className="h-5 w-5 text-white" />
                              ) : group.speaker === "Patient" ? (
                                <User className="h-5 w-5 text-white" />
                              ) : (
                                <User className="h-5 w-5 text-white" />
                              )}
                            </motion.div>

                            {/* Message Content */}
                            <div className="flex-1 min-w-0">
                              {/* Header */}
                              <div
                                className={cn(
                                  "flex items-center gap-2 mb-1",
                                  group.speaker === "Patient" && "flex-row-reverse"
                                )}
                              >
                                <span
                                  className={cn(
                                    "font-semibold text-sm",
                                    group.speaker === "Doctor"
                                      ? "text-blue-700"
                                      : group.speaker === "Patient"
                                      ? "text-green-700"
                                      : "text-gray-700"
                                  )}
                                >
                                  {group.speaker}
                                </span>
                              </div>

                              {/* Message Bubble */}
                              <div
                                className={cn(
                                  "relative rounded-2xl px-4 py-3 shadow-sm cursor-pointer transition-all duration-300",
                                  group.speaker === "Doctor"
                                    ? isCurrentlyPlaying
                                      ? "bg-blue-200 border-2 border-blue-500 shadow-lg"
                                      : "bg-blue-50 hover:bg-blue-100 border border-blue-200"
                                    : group.speaker === "Patient"
                                    ? isCurrentlyPlaying
                                      ? "bg-green-200 border-2 border-green-500 shadow-lg"
                                      : "bg-green-50 hover:bg-green-100 border border-green-200"
                                    : isCurrentlyPlaying
                                    ? "bg-orange-200 border-2 border-orange-500 shadow-lg"
                                    : "bg-gray-50 hover:bg-gray-100 border border-gray-200",
                                  !isCurrentlyPlaying && "group-hover:shadow-md"
                                )}
                              >
                                {/* All messages from this speaker in this group */}
                                {group.messages.map((message: Message, idx: number) => {
                                  return (
                                    <p
                                      key={message.id}
                                      className="text-gray-800 leading-relaxed text-sm mb-1 last:mb-0"
                                    >
                                      {highlightText(message.text, awsEntities, muscleTerms)}
                                    </p>
                                  );
                                })}
                                {/* Timestamp and Audio Seek (for the first message in the group) */}
                                <div
                                  className={cn(
                                    "flex items-center gap-2 mt-2 text-xs text-gray-500",
                                    group.speaker === "Patient" && "flex-row-reverse"
                                  )}
                                >
                                  <span>
                                    {consultationStartTime
                                      ? `${Math.floor(relativeTime / 60)}:${String(
                                          Math.floor(relativeTime % 60)
                                        ).padStart(2, "0")}`
                                      : new Date(
                                          group.messages[0].timestamp
                                        ).toLocaleTimeString([], {
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })}
                                  </span>
                                  {recordedAudio && (
                                    <span className="flex items-center gap-1 text-blue-600 hover:text-blue-700 transition-colors">
                                      <Volume2 className="h-3 w-3" />
                                      <span>Click to seek</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

                {messages.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="text-center text-gray-500 py-12"
                  >
                    <MessageSquare className="h-16 w-16 mx-auto mb-4 opacity-30" />
                    <h3 className="text-lg font-medium mb-2">
                      Ready for Real-time Transcription
                    </h3>
                    <p>
                      Click &quot;Start Recording&quot; to begin live
                      transcription with:
                    </p>
                    <ul className="mt-2 text-sm space-y-1">
                      <li>• Advanced speaker detection</li>
                      <li>• Real-time interim results</li>
                      <li>• Voice activity detection</li>
                      <li>• Smart endpointing</li>
                      <li>• Medical vocabulary optimization</li>
                    </ul>
                  </motion.div>
                )}
              </div>
            </CardContent>
          </Card>
          {/* Recording Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Mic className="h-5 w-5" />
                <span>Real-time Transcription</span>
                {speechDetected && (
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    {/* Start/Pause Toggle Button */}
                    <motion.div
                      variants={buttonHoverVariants}
                      whileHover="hover"
                      whileTap="tap"
                    >
                      <Button
                        onClick={
                          isRecording ? pauseRecording : startConsultation
                        }
                        disabled={connectionStatus === "connecting"}
                        variant={isRecording ? "secondary" : "default"}
                        size="lg"
                      >
                        {connectionStatus === "connecting" ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : isRecording ? (
                          <Square className="h-4 w-4 mr-2" />
                        ) : (
                          <Mic className="h-4 w-4 mr-2" />
                        )}
                        {connectionStatus === "connecting"
                          ? "Connecting..."
                          : isRecording
                          ? "Pause"
                          : recordingState === "paused"
                          ? "Resume"
                          : "Start"}
                      </Button>
                    </motion.div>

                    {/* Stop Recording Button */}
                    <motion.div
                      variants={buttonHoverVariants}
                      whileHover="hover"
                      whileTap="tap"
                    >
                      <Button
                        onClick={stopRecording}
                        disabled={recordingState === "stopped" || !isRecording}
                        variant="outline"
                        size="lg"
                      >
                        <Square className="h-4 w-4 mr-2" />
                        Stop
                      </Button>
                    </motion.div>

                    {/* End Consultation Button */}
                    <motion.div
                      variants={buttonHoverVariants}
                      whileHover="hover"
                      whileTap="tap"
                    >
                      <Button
                        onClick={endConsultation}
                        disabled={!consultationStartTime}
                        variant="destructive"
                        size="lg"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        End
                      </Button>
                    </motion.div>
                  </div>

                  {currentSpeaker && (
                    <Badge variant="outline" className="animate-pulse">
                      Speaking: {currentSpeaker}
                    </Badge>
                  )}

                  {metadata && (
                    <Badge variant="secondary">
                      {metadata.model_info?.name} •{" "}
                      {metadata.model_info?.version}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <motion.div
                    variants={buttonHoverVariants}
                    whileHover="hover"
                    whileTap="tap"
                  >
                    <Button
                      onClick={clearMessages}
                      variant="outline"
                      size="sm"
                      disabled={messages.length === 0}
                    >
                      Clear
                    </Button>
                  </motion.div>
                  <motion.div
                    variants={buttonHoverVariants}
                    whileHover="hover"
                    whileTap="tap"
                  >
                    <Button
                      onClick={downloadTranscript}
                      variant="outline"
                      size="sm"
                      disabled={messages.length === 0}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>
                  </motion.div>
                </div>
              </div>

              {/* Error Display */}
              {streamingError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="h-4 w-4 text-red-500" />
                    <span className="text-red-700 text-sm">
                      {streamingError}
                    </span>
                  </div>
                </div>
              )}

              {/* Interim Results Display */}
              {interimText && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                  <div className="flex items-center space-x-2">
                    <Volume2 className="h-4 w-4 text-blue-500 animate-pulse" />
                    <span className="text-blue-700 text-sm italic">
                      Interim: &quot;{interimText}&quot;
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {(isRecording ||
            recordingState !== "stopped" ||
            suggestedQuestions.length > 0) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="h-5 w-5" />
                    <span>Real-time AI Suggestions</span>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {suggestedQuestions.length > 0 ? (
                  <div className="space-y-4">
                    {suggestedQuestions.map((category, index: number) => (
                      <motion.div
                        key={category.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="border rounded-lg p-3"
                      >
                        <h4 className="font-medium text-sm mb-2">
                          {category.category}
                        </h4>
                        <div className="space-y-1">
                          {category.questions.map(
                            (question: string, qIndex: number) => (
                              <motion.div
                                key={qIndex}
                                whileHover={{ scale: 1.01 }}
                                className="text-xs text-gray-600 p-2 bg-gray-50 rounded cursor-pointer hover:bg-gray-100 transition-colors"
                                onClick={() => {
                                  // Copy to clipboard
                                  navigator.clipboard.writeText(question);
                                }}
                              >
                                {question}
                              </motion.div>
                            )
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-gray-500 py-6">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5 }}
                    >
                      <Sparkles className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">
                        {isGeneratingQuestions ? (
                          <span className="flex items-center justify-center space-x-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Generating AI suggestions...</span>
                          </span>
                        ) : messages.length === 0 ? (
                          "AI suggestions will appear as the conversation develops"
                        ) : (
                          "Analyzing conversation for relevant suggestions..."
                        )}
                      </p>
                    </motion.div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Enhanced Sidebar */}
        <div className="col-span-1 grid gap-4">
          {/* AI Summary */}
          {consultationEnded && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FileText className="h-5 w-5" />
                  <span>AI Medical Summary</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <MarkdownDisplay content={summary} />
                <div className="mt-4">
                  <motion.div
                    variants={buttonHoverVariants}
                    whileHover="hover"
                    whileTap="tap"
                  >
                    <Button
                      onClick={() =>
                        generateMedicalReportPDF({
                          patientName: appointment?.patientName || "",
                          date: appointment?.date || "",
                          time: appointment?.time || "",
                          duration: appointment?.duration || "N/A",
                          sessionId: `session-${Date.now()}`,
                          summary: summary,
                          messages: messages.map((msg) => ({
                            speaker: msg.speaker,
                            text: msg.text,
                            timestamp: msg.timestamp,
                          })),
                        })
                      }
                      className="w-full"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download Medical Report
                    </Button>
                  </motion.div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Enhanced Session Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Live Session Statistics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Connection Status Section */}
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div
                      className={cn(
                        "w-2 h-2 rounded-full",
                        connectionStatus === "connected"
                          ? "bg-green-500"
                          : connectionStatus === "connecting"
                          ? "bg-yellow-500"
                          : connectionStatus === "error"
                          ? "bg-red-500"
                          : "bg-gray-400"
                      )}
                    />
                    <span className="text-sm font-bold">
                      {connectionStatus.charAt(0).toUpperCase() +
                        connectionStatus.slice(1)}
                    </span>
                  </div>
                  {speechDetected && (
                    <span className="text-blue-600 flex items-center text-xs">
                      <Volume2 className="h-3 w-3 mr-1" />
                      Speech Active
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-600">
                  <b>Features:</b> Diarization • Interim Results • VAD •
                  Endpointing
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <motion.div
                  className="text-center p-3 bg-blue-50 rounded-lg"
                  whileHover={{ scale: 1.02 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="text-2xl font-bold text-blue-600">
                    {messages.length}
                  </div>
                  <div className="text-xs text-blue-600">Messages</div>
                </motion.div>
                <motion.div
                  className="text-center p-3 bg-green-50 rounded-lg"
                  whileHover={{ scale: 1.02 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="text-2xl font-bold text-green-600">
                    {[...new Set(messages.map((m) => m.speaker))].length}
                  </div>
                  <div className="text-xs text-green-600">Speakers</div>
                </motion.div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Avg Confidence:</span>
                  <span className="text-sm font-medium">
                    {messages.length > 0
                      ? Math.round(
                          (messages.reduce(
                            (acc, msg) => acc + (msg.confidence || 0),
                            0
                          ) /
                            messages.length) *
                            100
                        )
                      : 0}
                    %
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Connection:</span>
                  <span
                    className={`text-sm font-medium capitalize ${
                      connectionStatus === "connected"
                        ? "text-green-600"
                        : connectionStatus === "error"
                        ? "text-red-600"
                        : "text-gray-600"
                    }`}
                  >
                    {connectionStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Model:</span>
                  <span className="text-sm font-medium">
                    {metadata?.model_info?.name || "Nova-2-Medical"}
                  </span>
                </div>
              </div>

              {/* Real-time indicators */}
              <div className="pt-3 border-t">
                <div className="flex items-center justify-between text-xs">
                  <span>Speech Detection:</span>
                  <span
                    className={`font-medium ${
                      speechDetected ? "text-green-600" : "text-gray-400"
                    }`}
                  >
                    {speechDetected ? "Active" : "Standby"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span>Interim Results:</span>
                  <span
                    className={`font-medium ${
                      interimText ? "text-blue-600" : "text-gray-400"
                    }`}
                  >
                    {interimText ? "Processing" : "Ready"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span>Current Speaker:</span>
                  <span
                    className={`font-medium ${
                      currentSpeaker ? "text-purple-600" : "text-gray-400"
                    }`}
                  >
                    {currentSpeaker || "None"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Muscle Info Modal */}
      <MuscleInfoModal
        open={muscleInfoModalOpen}
        onOpenChange={setMuscleInfoModalOpen}
        muscleName={selectedMuscleName}
        muscleData={selectedMuscleData}
      />
    </motion.div>
  );
}
