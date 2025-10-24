import { NextRequest, NextResponse } from 'next/server';
import twilio from 'twilio';

// Test endpoint to send SMS
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { to, message } = body;

    // Initialize Twilio client
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;

    if (!accountSid || !authToken || !fromNumber) {
      return NextResponse.json(
        { error: 'Twilio credentials not configured in environment variables' },
        { status: 500 }
      );
    }

    const client = twilio(accountSid, authToken);

    // Send SMS
    const messageResult = await client.messages.create({
      body: message || 'Test message from your webhook!',
      from: fromNumber,
      to: to || '+13604043153', // Default to your number
    });

    console.log('SMS sent successfully:', messageResult.sid);

    return NextResponse.json({
      success: true,
      messageSid: messageResult.sid,
      to: messageResult.to,
      status: messageResult.status,
    });

  } catch (error: any) {
    console.error('Error sending test SMS:', error);
    return NextResponse.json(
      { 
        error: 'Failed to send SMS',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

