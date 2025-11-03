import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { sendSlotConfirmationMessage, SlotOption } from '@/lib/twilio-client';

export async function POST(request: NextRequest) {
  try {
    // Parse Twilio webhook data (form-urlencoded)
    const formData = await request.formData();
    const from = formData.get('From') as string;
    const body = formData.get('Body') as string;
    const messageSid = formData.get('MessageSid') as string;
    const messageStatus = formData.get('MessageStatus') as string;
    const smsStatus = formData.get('SmsStatus') as string;
    const to = formData.get('To') as string;
    const direction = formData.get('Direction') as string; // Key field: inbound vs outbound

    console.log('Twilio webhook received:', { 
      from, 
      to, 
      body, 
      direction, 
      messageStatus, 
      smsStatus, 
      messageSid 
    });

    // ⚠️ CRITICAL: Only process INBOUND messages from users
    // Filter out all outbound messages and status callbacks
    
    // Check 1: If direction field exists, only allow 'inbound' or 'inbound-*'
    if (direction && !direction.startsWith('inbound')) {
      console.log('Ignoring outbound message or status callback (by direction):', { direction, messageStatus, smsStatus });
      return new NextResponse('OK', { status: 200 });
    }

    // Check 2: If direction is null but smsStatus/messageStatus exists, it's likely a status callback
    // CRITICAL: 'received' is a status value that Twilio sends for delivery confirmations!
    const statusValues = ['sent', 'delivered', 'undelivered', 'failed', 'queued', 'received', 'sending', 'accepted'];
    
    if (messageStatus && statusValues.includes(messageStatus.toLowerCase())) {
      console.log('Ignoring status callback by messageStatus:', { messageStatus, direction });
      return new NextResponse('OK', { status: 200 });
    }
    
    if (smsStatus && statusValues.includes(smsStatus.toLowerCase())) {
      console.log('Ignoring status callback by smsStatus:', { smsStatus, direction });
      return new NextResponse('OK', { status: 200 });
    }

    // Check 3: If direction is null AND we have both smsStatus/messageStatus, definitely a callback
    if (!direction && (smsStatus || messageStatus)) {
      console.log('Ignoring webhook with null direction and status fields (likely callback):', { smsStatus, messageStatus });
      return new NextResponse('OK', { status: 200 });
    }

    // Ensure From is NOT our Twilio number (echo prevention)
    const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
    if (twilioPhoneNumber && from === twilioPhoneNumber) {
      console.log('Ignoring message from our own Twilio number');
      return new NextResponse('OK', { status: 200 });
    }

    if (!from || !body) {
      console.log('Missing From or Body - ignoring webhook');
      return new NextResponse('OK', { status: 200 });
    }

    // Normalize phone number (remove spaces, dashes, etc.)
    const normalizedPhone = from.replace(/[\s\-()]/g, '');

    // Find the latest pending slot offer for this phone number
    const patientForm = await prisma.patientFormSubmission.findFirst({
      where: {
        phone: {
          contains: normalizedPhone.slice(-10), // Match last 10 digits
        },
        status: 'slots_sent',
      },
      orderBy: {
        updatedAt: 'desc',
      },
      include: {
        slotOffers: {
          where: {
            status: 'pending',
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
      },
    });

    if (!patientForm || patientForm.slotOffers.length === 0) {
      console.log('No pending slot offer found for phone:', from);
      // Return 200 to acknowledge webhook even if no action taken
      return new NextResponse('OK', { status: 200 });
    }

    const slotOffer = patientForm.slotOffers[0];
    const slots = slotOffer.slots as unknown as SlotOption[];

    // Parse the user's reply (expecting a number)
    const userChoice = parseInt(body.trim(), 10);

    if (isNaN(userChoice) || userChoice < 1 || userChoice > slots.length) {
      console.log('Invalid slot selection:', body, '- Silently ignoring');
      // Don't send error message - this could be callback echo or test message
      // Silently acknowledge to avoid spam
      return new NextResponse('OK', { status: 200 });
    }

    // Get the confirmed slot (array is 0-indexed)
    const confirmedSlot = slots[userChoice - 1];

    // Update slot offer status
    await prisma.slotOffer.update({
      where: { id: slotOffer.id },
      data: {
        status: 'confirmed',
        patientConfirmedSlot: confirmedSlot as any,
        confirmedAt: new Date(),
      },
    });

    // Update patient form status
    await prisma.patientFormSubmission.update({
      where: { id: patientForm.id },
      data: {
        status: 'slots_confirmed',
      },
    });

    // Send confirmation SMS to patient
    const doctor = await prisma.doctor.findUnique({
      where: { id: slotOffer.doctorId },
    });

    if (doctor) {
      await sendSlotConfirmationMessage(
        patientForm.phone,
        patientForm.name,
        doctor.name,
        confirmedSlot
      );
    }

    console.log('Slot confirmed successfully:', {
      patientForm: patientForm.id,
      slotOffer: slotOffer.id,
      confirmedSlot,
    });

    return new NextResponse('OK', { status: 200 });
  } catch (error) {
    console.error('Error processing Twilio webhook:', error);
    // Return 200 to prevent Twilio from retrying
    return new NextResponse('Error processed', { status: 200 });
  }
}

