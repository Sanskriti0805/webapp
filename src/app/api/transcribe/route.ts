import { NextRequest } from 'next/server';
import { createClient, ListenLiveClient } from '@deepgram/sdk';

const DEEPGRAM_API_KEY = process.env.DEEPGRAM_API_KEY;
if (!DEEPGRAM_API_KEY) {
  throw new Error('Deepgram API key is required');
}
const deepgram = createClient(DEEPGRAM_API_KEY);

const model = "nova-3-medical";

const activeConnections = new Map<string, ListenLiveClient>();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get('sessionId') || `session-${Date.now()}`;

  console.log(`🔗 Creating Deepgram connection for session: ${sessionId}`);
  console.log(`🔑 Using API key: ${DEEPGRAM_API_KEY ? DEEPGRAM_API_KEY.substring(0, 8) + '...' : 'None'}`);

  try {
    const connection = deepgram.listen.live({
      model: model,
      language: "en",
      // language: "en-US",
      // encoding: "linear16",
      // channels: 1,
      // sample_rate: 16000,
      smart_format: true,
      diarize: true,
      interim_results: true,
      utterance_end_ms: 1000,
      vad_events: true,
      endpointing: 300,
      multichannel: false,
      punctuate: true,
      numerals: true
    });

    activeConnections.set(sessionId, connection);

    const stream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();

        connection.on('open', () => {
          console.log(`✅ Deepgram connection opened for session: ${sessionId}`);
          const data = {
            type: 'connection_opened',
            sessionId,
            timestamp: Date.now()
          };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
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
        }) => {
          console.log('📝 Got Transcription');
          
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
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(message)}\n\n`));
        });

        connection.on('SpeechStarted', () => {
          console.log('🎤 Speech started');
          const message = {
            type: 'speech_started',
            timestamp: Date.now()
          };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(message)}\n\n`));
        });

        connection.on('UtteranceEnd', () => {
          console.log('🔚 Utterance end');
          const message = {
            type: 'utterance_end',
            timestamp: Date.now()
          };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(message)}\n\n`));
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
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(message)}\n\n`));
        });

        connection.on('close', () => {
          console.log(`🔌 Deepgram connection closed for session: ${sessionId}`);
          activeConnections.delete(sessionId);
          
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

        // Send initial metadata
        const initData = {
          type: 'metadata',
          sessionId,
          timestamp: Date.now(),
          metadata: {
            request_id: sessionId,
            model_info: {
              name: model,
              version: connection.version,
              arch: "streaming"
            }
          }
        };
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(initData)}\n\n`));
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