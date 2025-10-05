import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { callAnalyticsService } from "@/lib/config/analytics-service";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "sk-svcacct-4Hl4UfSr6q42Hn3LSbj6CXXQ-ncxdF4nzc4LgMqNY5dwKNeJH6veIrGxAM523T3BlbkFJD3nju1TkU6TjLnw67DZYx87iO1jwlPJUjKsYAvF3C-HkwQnMSUSdDCowyvObgA",
});

export async function POST(request: NextRequest) {
  try {
    const { transcript, appointmentId } = await request.json();
    
    if (!transcript) {
      return NextResponse.json(
        { error: 'Transcript is required' },
        { status: 400 }
      );
    }

    const prompt = `
Based on this medical conversation transcript, generate relevant follow-up questions for the healthcare provider.

TRANSCRIPT:
${transcript}

Return a JSON object with a "questions" array containing categories and their questions. Use this format:

{
  "questions": [
    {
      "id": "symptom-clarification",
      "category": "Symptom Clarification",
      "questions": ["Question 1", "Question 2", "Question 3"]
    },
    {
      "id": "medical-history",
      "category": "Medical History",
      "questions": ["Question 1", "Question 2", "Question 3"]
    }
  ]
}

Focus on:
- Symptom clarification
- Medical history
- Associated symptoms
- Timeline and progression

Provide 3-4 questions per category and 2-3 categories maximum.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { 
          role: "system", 
          content: "You are a medical assistant. Always return responses in valid JSON format only, with no additional text or explanations." 
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 600,
      response_format: { type: "json_object" }
    });

    const content = response.choices?.[0]?.message?.content?.trim();
    
    if (appointmentId && response.usage) {
      try {
        await callAnalyticsService('/api/analytics/track-tokens', {
          method: 'POST',
          body: JSON.stringify({
            appointmentId,
            questionsTokens: response.usage.total_tokens || 0,
            questionsInputTokens: response.usage.prompt_tokens || 0,
            questionsOutputTokens: response.usage.completion_tokens || 0
          })
        }).catch(error => {
          console.error('Failed to track OpenAI questions tokens:', error);
        });
      } catch (error) {
        console.error('Failed to track OpenAI questions tokens:', error);
      }
    }
    
    try {
      const parsed = JSON.parse(content || '{"questions": []}');
      const questions = parsed.questions || [];
      return NextResponse.json({ questions });
    } catch (parseError) {
      console.error('Failed to parse OpenAI response:', parseError);
      // Fallback to default questions if parsing fails
      const defaultQuestions = [
        {
          id: "general-assessment",
          category: "General Assessment",
          questions: [
            "Can you rate your pain on a scale of 1-10?",
            "When did these symptoms first start?",
            "Have you noticed any patterns or triggers?",
            "How are these symptoms affecting your daily activities?",
          ]
        }
      ];
      return NextResponse.json({ questions: defaultQuestions });
    }
  } catch (error) {
    console.error('OpenAI Question Generation Error:', error);
    return NextResponse.json(
      { error: 'Question generation failed' },
      { status: 500 }
    );
  }
} 