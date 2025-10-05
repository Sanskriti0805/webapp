import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import axios from 'axios';
import https from 'https';
import { generateMedicalReportPDF } from "@/lib/pdf-generator";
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
    
    if (appointmentId && response.usage) {
      try {
        await callAnalyticsService('/api/analytics/track-tokens', {
          method: 'POST',
          body: JSON.stringify({
            appointmentId,
            summaryTokens: response.usage.total_tokens,
            summaryInputTokens: response.usage.prompt_tokens || 0,
            summaryOutputTokens: response.usage.completion_tokens || 0
          })
        }).catch(error => {
          console.error('Failed to track OpenAI tokens:', error);
        });
      } catch (error) {
        console.error('Failed to track OpenAI tokens:', error);
      }
    }
    
    console.log('OpenAI Summary:');
    //@123 Ayush remove 
    const httpsAgent = new https.Agent({
      rejectUnauthorized: false, // ⬅️ accept expired / self‑signed certs
    });

    const api = axios.create({ httpsAgent });
    console.log('OpenAI Summary:2');
    //@here add summary

    // Example: Axios POST to https://api.livconnect.ai/media/upload-aws-2
    // Install axios if not already: npm install axios
   // var url
    try {
      console.log('OpenAI Summary:3');
      const axiosResponse = await api.post(
        'https://api.livconnect.ai/media/upload-aws-2',
        {
          patientId: "32",
          files: [
            {
              fileName: "test2",
              fileType: "application/pdf"
            }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json'
            // Add authorization headers if required
          }
        }
      );
      console.log('Axios POST response:', axiosResponse.data);
     // url = axiosResponse.data.files[0].url;
    } catch (axiosError) {
      console.error('Axios POST error:', axiosError);
    }

    const pdf = await generateMedicalReportPDF({
      patientName: "Neeraj",
      date: Date.now().toLocaleString(),
      time: Date.now().toLocaleString(),
      duration: "N/A",
      sessionId: appointmentId || 'unknown',
      summary: summary!,
      messages: []
    })


    // const pdfData = pdf.output('arraybuffer')

    pdf.close();

// convert to Buffer
    // const pdfBuffer = Buffer.from(new Uint8Array(pdfData));

    // const buffer = Buffer.from(pdf, 'base64');
    try {
      // await axios.put(url, pdfBuffer, {
      //   headers: {
      //     'Content-Type': 'application/pdf',
      //     'Content-Length': pdfBuffer.length,
      //   },
      //   timeout: 15000,
      // });
    } catch (error) {
      console.error('Error uploading PDF:', error);
    }
    // axios.put(url, pdf, {
    //   headers: {
    //     'Content-Type': 'application/pdf',
    //     'Content-Disposition': `attachment; filename="medical-report-${Date.now()}.pdf"`
    //   }
    // })

    return NextResponse.json({ summary });
  } catch (error) {
    console.error('OpenAI Summarization Error:', error);
    return NextResponse.json(
      { error: 'Summarization failed' },
      { status: 500 }
    );
  }
} 