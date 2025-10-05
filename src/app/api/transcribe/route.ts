import { NextRequest } from 'next/server';
import { createClient, ListenLiveClient } from '@deepgram/sdk';
import { DEEPGRAM_CONFIG, validateDeepgramConfig } from '@/lib/config/deepgram';

// Validate configuration
validateDeepgramConfig();

const DEEPGRAM_API_KEY = process.env.DEEPGRAM_API_KEY!;
const deepgram = createClient(DEEPGRAM_API_KEY);

const activeConnections = new Map<string, ListenLiveClient>();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get('sessionId');

  if (!sessionId) {
    return Response.json({ error: 'Session ID is required' }, { status: 400 });
  }

  try {
    const connection = deepgram.listen.live({
      model: DEEPGRAM_CONFIG.model,
      language: DEEPGRAM_CONFIG.language,
      smart_format: DEEPGRAM_CONFIG.smartFormat,
      diarize: DEEPGRAM_CONFIG.diarize,
      interim_results: DEEPGRAM_CONFIG.interimResults,
      utterance_end_ms: DEEPGRAM_CONFIG.utteranceEndMs,
      vad_events: DEEPGRAM_CONFIG.vadEvents,
      endpointing: DEEPGRAM_CONFIG.endpointing,
      multichannel: DEEPGRAM_CONFIG.multichannel,
      punctuate: DEEPGRAM_CONFIG.punctuate,
      numerals: DEEPGRAM_CONFIG.numerals
    });

    activeConnections.set(sessionId, connection);

    const stream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();
        let isControllerClosed = false;
        
        // Helper function to safely enqueue data
        const safeEnqueue = (data: string) => {
          if (!isControllerClosed) {
            try {
              controller.enqueue(encoder.encode(data));
            } catch (error) {
              console.warn('Controller already closed, ignoring message');
              isControllerClosed = true;
            }
          }
        };

        connection.on('open', () => {
          const data = {
            type: 'connection_opened',
            sessionId,
            timestamp: Date.now()
          };
          safeEnqueue(`data: ${JSON.stringify(data)}\n\n`);
        });

        connection.on('Results', (data: { 
          channel?: { 
            alternatives?: Array<{ 
              transcript?: string; 
              confidence?: number; 
              words?: Array<{ 
                word: string; 
                start: number; 
                end: number; 
                confidence: number; 
                speaker?: number; 
              }>; 
            }>; 
            speaker?: number; 
          }; 
          is_final: boolean;
          metadata?: any;
          request_id?: string;
        }) => {
          
          const results = data.channel?.alternatives?.[0];
          if (!results?.transcript) return;
          
          const transcript = results.transcript;
          const words = results.words || [];
          
          let speakerId: number | null = null;
          let speakerLabel = 'Unknown Speaker';
          
          if (words.length > 0) {
            const wordsWithSpeaker = words.filter(w => typeof w.speaker === 'number');
            if (wordsWithSpeaker.length > 0) {
              speakerId = wordsWithSpeaker[0].speaker!;
              speakerLabel = `Speaker ${speakerId + 1}`;
            }
          }
          
          if (speakerId === null && data.channel?.speaker !== undefined) {
            speakerId = data.channel.speaker;
            speakerLabel = `Speaker ${speakerId + 1}`;
          }
          
          const message = {
            type: data.is_final ? 'transcript' : 'interim',
            transcript,
            speaker: speakerLabel,
            speakerId: speakerId,
            confidence: results.confidence || 0,
            timestamp: Date.now(),
            is_final: data.is_final,
            words: words.map((word) => ({
              word: word.word,
              start: word.start,
              end: word.end,
              confidence: word.confidence,
              speaker: word.speaker
            }))
          };
          
          console.log(`🎯 Speaker detection: "${transcript}" -> ${speakerLabel} (ID: ${speakerId})`);
          safeEnqueue(`data: ${JSON.stringify(message)}\n\n`);
        });

        connection.on('SpeechStarted', () => {
          console.log('🎤 Speech started');
          const message = {
            type: 'speech_started',
            timestamp: Date.now()
          };
          safeEnqueue(`data: ${JSON.stringify(message)}\n\n`);
        });

        connection.on('UtteranceEnd', () => {
          console.log('🔚 Utterance end');
          const message = {
            type: 'utterance_end',
            timestamp: Date.now()
          };
          safeEnqueue(`data: ${JSON.stringify(message)}\n\n`);
        });

        connection.on('Metadata', (metadata) => {
          // Only send metadata if we have a real request_id from Deepgram
          const realRequestId = metadata.request_id || metadata.requestId;
          if (realRequestId) {
            const message = {
              type: 'metadata',
              timestamp: Date.now(),
              metadata: {
                request_id: realRequestId,
                model_info: {
                  name: DEEPGRAM_CONFIG.model,
                  version: connection.version || 'unknown',
                  arch: "streaming"
                },
                raw_metadata: metadata
              }
            };
            safeEnqueue(`data: ${JSON.stringify(message)}\n\n`);
          }
        });
        connection.on('error', (error) => {
          console.error('❌ Deepgram error details:', {
            message: error.message,
            type: error.type,
            code: error.code,
            stack: error.stack,
            full: error
          });
          const message = {
            type: 'error',
            error: error.message || error.type || 'Deepgram connection error',
            timestamp: Date.now()
          };
          safeEnqueue(`data: ${JSON.stringify(message)}\n\n`);
        });

        connection.on('close', () => {
          console.log(`🔌 Deepgram connection closed for session: ${sessionId}`);
          activeConnections.delete(sessionId);
          isControllerClosed = true;
          
          try {
            const message = {
              type: 'connection_closed',
              sessionId,
              timestamp: Date.now()
            };
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(message)}\n\n`));
            controller.close();
          } catch (error: unknown) {
            console.log('Controller already closed for session: ', sessionId, error);
          }
        });

      },

      cancel() {
        console.log(`🛑 Stream cancelled for session: ${sessionId}`);
        const connection = activeConnections.get(sessionId);
        if (connection) {
          connection.requestClose();
          activeConnections.delete(sessionId);
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });

  } catch (error) {
    console.error('❌ Failed to create Deepgram connection:', error);
    return Response.json(
      { error: 'Failed to create connection' },
      { status: 500 }
    );
  }
}

// Handle audio streaming
export async function PUT(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get('sessionId');

  if (!sessionId) {
    return Response.json({ error: 'Session ID required' }, { status: 400 });
  }

  const connection = activeConnections.get(sessionId);
  if (!connection) {
    return Response.json({ error: 'No active connection found' }, { status: 404 });
  }

  try {
    const audioData = await request.arrayBuffer();
    console.log(`🎵 Sending ${audioData.byteLength} bytes to Deepgram for session: ${sessionId}`);
    
    // Send audio data to Deepgram
    connection.send(audioData);

    return Response.json({ 
      success: true, 
      bytesProcessed: audioData.byteLength,
      sessionId 
    });

  } catch (error) {
    console.error('❌ Failed to process audio:', error);
    return Response.json(
      { error: 'Failed to process audio' },
      { status: 500 }
    );
  }
}

// Handle preflight requests
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
} 