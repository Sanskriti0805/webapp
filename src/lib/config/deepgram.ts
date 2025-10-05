/**
 * Deepgram Configuration
 * Centralized configuration for Deepgram settings
 */

export const DEEPGRAM_CONFIG = {
  // Model configuration
  model: process.env.DEEPGRAM_MODEL || 'nova-3-medical',
  language: process.env.DEEPGRAM_LANGUAGE || 'en',
  
  // API configuration
  batchSize: parseInt(process.env.DEEPGRAM_BATCH_SIZE || '10'),
  cacheTtl: parseInt(process.env.DEEPGRAM_CACHE_TTL || '300000'), // 5 minutes
  retryAttempts: parseInt(process.env.DEEPGRAM_RETRY_ATTEMPTS || '2'),
  
  // Streaming configuration
  smartFormat: process.env.DEEPGRAM_SMART_FORMAT !== 'false',
  diarize: process.env.DEEPGRAM_DIARIZE !== 'false',
  interimResults: process.env.DEEPGRAM_INTERIM_RESULTS !== 'false',
  utteranceEndMs: parseInt(process.env.DEEPGRAM_UTTERANCE_END_MS || '1000'),
  vadEvents: process.env.DEEPGRAM_VAD_EVENTS !== 'false',
  endpointing: parseInt(process.env.DEEPGRAM_ENDPOINTING || '300'),
  multichannel: process.env.DEEPGRAM_MULTICHANNEL === 'true',
  punctuate: process.env.DEEPGRAM_PUNCTUATE !== 'false',
  numerals: process.env.DEEPGRAM_NUMERALS !== 'false',
};

// Validate configuration
export function validateDeepgramConfig() {
  if (!process.env.DEEPGRAM_API_KEY) {
    throw new Error('DEEPGRAM_API_KEY is not set in environment variables');
  }
  
  if (!process.env.DEEPGRAM_PROJECT_ID) {
    throw new Error('DEEPGRAM_PROJECT_ID is not set in environment variables');
  }
  
  // Validate numeric values
  if (isNaN(DEEPGRAM_CONFIG.batchSize) || DEEPGRAM_CONFIG.batchSize < 1) {
    throw new Error('DEEPGRAM_BATCH_SIZE must be a positive number');
  }
  
  if (isNaN(DEEPGRAM_CONFIG.cacheTtl) || DEEPGRAM_CONFIG.cacheTtl < 0) {
    throw new Error('DEEPGRAM_CACHE_TTL must be a non-negative number');
  }
  
  if (isNaN(DEEPGRAM_CONFIG.retryAttempts) || DEEPGRAM_CONFIG.retryAttempts < 0) {
    throw new Error('DEEPGRAM_RETRY_ATTEMPTS must be a non-negative number');
  }
}
