import { NextRequest, NextResponse } from 'next/server';

// Test endpoint to simulate Twilio webhook
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone, message } = body;

    // Simulate Twilio webhook format
    const formData = new FormData();
    formData.append('Body', message || '1');
    formData.append('From', phone || '+13604043153');

    // Call the actual webhook
    const webhookResponse = await fetch('http://localhost:3000/api/sms-webhook', {
      method: 'POST',
      body: formData,
    });

    const responseText = await webhookResponse.text();

    return NextResponse.json({
      success: true,
      webhookResponse: responseText,
      status: webhookResponse.status,
    });

  } catch (error: any) {
    console.error('Error testing webhook:', error);
    return NextResponse.json(
      { 
        error: 'Failed to test webhook',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

