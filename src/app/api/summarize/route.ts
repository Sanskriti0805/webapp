import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "sk-svcacct-4Hl4UfSr6q42Hn3LSbj6CXXQ-ncxdF4nzc4LgMqNY5dwKNeJH6veIrGxAM523T3BlbkFJD3nju1TkU6TjLnw67DZYx87iO1jwlPJUjKsYAvF3C-HkwQnMSUSdDCowyvObgA",
});

export async function POST(request: NextRequest) {
  try {
    const { transcript } = await request.json();
    
    if (!transcript) {
      return NextResponse.json(
        { error: 'Transcript is required' },
        { status: 400 }
      );
    }

    const prompt = `
You are a medical AI assistant. Analyze this medical conversation transcript and create a comprehensive clinical summary.

TRANSCRIPT:
${transcript}

Please create a detailed medical summary in markdown format with the following sections:

## Chief Complaint
- Main reason for the visit

## Present Illness
- History of present illness
- Symptom details (onset, duration, severity, etc.)

## Assessment
- Clinical observations and findings
- Pain scales or other measurements mentioned

## Symptoms Reported
- List all symptoms mentioned by the patient
- Include severity, location, and characteristics

## Medical History Discussion
- Any previous medical history discussed
- Current medications mentioned
- Allergies or contraindications

## Plan/Recommendations
- Any treatment plans discussed
- Follow-up recommendations
- Further investigations suggested

## Additional Notes
- Any other relevant clinical information

Use proper markdown formatting with:
- **Bold** for important medical terms, symptoms, and diagnoses
- Bullet points for lists
- Clear section headers
- Professional medical terminology
- Structured, easy-to-read format for healthcare professionals

Keep the summary comprehensive but concise. Focus on clinically relevant information only.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.5,
      max_tokens: 1000,
    });

    const summary = response.choices?.[0]?.message?.content?.trim();
    
    return NextResponse.json({ summary });
  } catch (error) {
    console.error('OpenAI Summarization Error:', error);
    return NextResponse.json(
      { error: 'Summarization failed' },
      { status: 500 }
    );
  }
} 