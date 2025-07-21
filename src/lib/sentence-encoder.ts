import OpenAI from 'openai';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || 'sk-svcacct-4Hl4UfSr6q42Hn3LSbj6CXXQ-ncxdF4nzc4LgMqNY5dwKNeJH6veIrGxAM523T3BlbkFJD3nju1TkU6TjLnw67DZYx87iO1jwlPJUjKsYAvF3C-HkwQnMSUSdDCowyvObgA';
if (!OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY is not set in environment variables');
}

const openai = new OpenAI({ apiKey: OPENAI_API_KEY });

/**
 * Encodes text using OpenAI's text-embedding-ada-002 model.
 * Returns a Promise<number[]> embedding.
 */
export async function encodeText(text: string): Promise<number[]> {
  console.log('🔍 Encoding text:', text);
  try {
    const response = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: text,
    });
    const embedding = response.data[0]?.embedding;
    if (!embedding) throw new Error('No embedding returned from OpenAI');
    return embedding;
  } catch (error) {
    console.error('❌ Failed to encode text with OpenAI:', error);
    throw error;
  }
} 