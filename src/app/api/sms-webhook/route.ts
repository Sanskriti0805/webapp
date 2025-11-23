import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import twilio from 'twilio';

// Disable body parser for Twilio webhook
export const dynamic = 'force-dynamic';

// Helper function to parse slot selection from message
function parseSlotFromMessage(messageBody: string, slots: any[]): any | null {
  const cleanedMessage = messageBody.trim().toLowerCase();
  
  // Try to match number-based selections like "1", "2", "slot 1", etc.
  const numberMatch = cleanedMessage.match(/(\d+)/);
  if (numberMatch) {
    const slotIndex = parseInt(numberMatch[1], 10) - 1; // Convert to 0-based index
    if (slotIndex >= 0 && slotIndex < slots.length) {
      return slots[slotIndex];
    }
  }
  
  // Try to match by date or time patterns in the slots
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    // Check if message contains the date or time from this slot
    if (cleanedMessage.includes(slot.date) || cleanedMessage.includes(slot.startTime)) {
      return slot;
    }
  }
  
  return null;
}

export async function POST(request: NextRequest) {
  try {
    // Parse the form data from Twilio webhook
    const formData = await request.formData();
    const Body = formData.get('Body') as string; 
    const From = formData.get('From') as string; 
    const To = formData.get('To') as string; 
    const MessageStatus = formData.get('MessageStatus') as string; 
    const SmsStatus = formData.get('SmsStatus') as string;
    const Direction = formData.get('Direction') as string; // Key field: inbound vs outbound
    const MessageSid = formData.get('MessageSid') as string;
    
    console.log('Received SMS webhook:', { 
      From, 
      To, 
      Body, 
      Direction, 
      MessageStatus, 
      SmsStatus,
      MessageSid 
    });

    // Create TwiML response
    const twiml = new twilio.twiml.MessagingResponse();

    // ⚠️ CRITICAL: Only process INBOUND messages from users
    // Filter out all outbound messages and status callbacks
    
    // Check 1: If Direction field exists, only allow 'inbound' or 'inbound-*'
    if (Direction && !Direction.startsWith('inbound')) {
      console.log('Ignoring outbound message or status callback (by Direction):', { Direction, MessageStatus, SmsStatus });
      return new NextResponse(twiml.toString(), {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      });
    }

    // Check 2: If Direction is null but SmsStatus/MessageStatus exists, it's likely a status callback
    // CRITICAL: 'received' is a status value that Twilio sends for delivery confirmations!
    const statusValues = ['sent', 'delivered', 'undelivered', 'failed', 'queued', 'received', 'sending', 'accepted'];
    
    if (MessageStatus && statusValues.includes(MessageStatus.toLowerCase())) {
      console.log('Ignoring status callback by MessageStatus:', { MessageStatus, Direction });
      return new NextResponse(twiml.toString(), {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      });
    }
    
    if (SmsStatus && statusValues.includes(SmsStatus.toLowerCase())) {
      console.log('Ignoring status callback by SmsStatus:', { SmsStatus, Direction });
      return new NextResponse(twiml.toString(), {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      });
    }

    // Check 3: If Direction is null AND we have both SmsStatus/MessageStatus, definitely a callback
    if (!Direction && (SmsStatus || MessageStatus)) {
      console.log('Ignoring webhook with null Direction and status fields (likely callback):', { SmsStatus, MessageStatus });
      return new NextResponse(twiml.toString(), {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      });
    }

    // Ensure From is NOT our Twilio number (echo prevention)
    const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
    if (twilioPhoneNumber && From === twilioPhoneNumber) {
      console.log('Ignoring message from our own Twilio number');
      return new NextResponse(twiml.toString(), {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      });
    }

    if (!From || !Body) {
      console.log('Missing From or Body - ignoring webhook');
      // Don't send error message, just acknowledge
      return new NextResponse(twiml.toString(), {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      });
    }

    // 1️⃣ Find the patient form by phone number (not patient table)
    const patientForm = await prisma.patientFormSubmission.findFirst({
      where: { phone: From },
      orderBy: { createdAt: 'desc' },
    });

    if (!patientForm) {
      console.log('No patient form found for phone:', From, '- Silently ignoring (not a registered patient)');
      // Don't send any message - silently acknowledge to avoid spam
      // This could be a wrong number or someone testing
      return new NextResponse(twiml.toString(), {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      });
    }

    // 2️⃣ Check if there's any active slot offer for this patient form
    const offer = await prisma.slotOffer.findFirst({
      where: {
        patientFormId: patientForm.id,
        status: 'pending',
      },
      include: { 
        doctor: true,
        patientForm: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!offer) {
      console.log('No pending slot offer found for patient form:', patientForm.id, '- Silently ignoring (likely already processed)');
      // Don't send any message to user - just acknowledge the webhook silently
      // This prevents spam when slot is already confirmed or no active offers
      return new NextResponse(twiml.toString(), {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      });
    }

    // Check if offer is expired
    if (offer.expiresAt && new Date(offer.expiresAt) < new Date()) {
      console.log('Slot offer expired for patient form:', patientForm.id, '- Silently ignoring');
      // Don't send message - offer is expired, likely old message from patient
      // Silently acknowledge to avoid spam
      return new NextResponse(twiml.toString(), {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      });
    }

    // 3️⃣ Parse patient's SMS reply (e.g. "1", "2", "Slot 1")
    const selectedSlot = parseSlotFromMessage(Body, offer.slots as any[]);

    if (!selectedSlot) {
      console.log('Could not parse slot selection from message:', Body, '- Silently ignoring');
      // Don't send error message - this could be a wrong number, test message, or callback echo
      // Sending a message here causes infinite loops because:
      // 1. We send "couldn't understand" message
      // 2. Twilio sends status callbacks for that message
      // 3. If callbacks have echo of message body, we process again
      // Better to stay silent and let patient retry or call office
      return new NextResponse(twiml.toString(), {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      });
    }

    console.log('Patient selected slot:', selectedSlot);

    // 4️⃣ Update DB: confirm slot, mark status
    await prisma.slotOffer.update({
      where: { id: offer.id },
      data: {
        status: 'confirmed',
        patientConfirmedSlot: selectedSlot,
        confirmedAt: new Date(),
      },
    });

    // Update patient form status to slots_confirmed
    await prisma.patientFormSubmission.update({
      where: { id: patientForm.id },
      data: {
        status: 'slots_confirmed',
      },
    });

    // 5️⃣ Format the selected slot for confirmation message
    const date = new Date(selectedSlot.date);
    const dateStr = date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    });
    
    const [hours, minutes] = selectedSlot.startTime.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    const timeStr = `${displayHour}:${minutes} ${ampm}`;

    // 6️⃣ Respond back to patient
    twiml.message(
      `Great! Your slot with Dr. ${offer.doctor.name} has been confirmed for ${dateStr} at ${timeStr}. Our staff will complete your booking shortly. Thank you!`
    );

    console.log('Slot confirmed successfully for patient form:', patientForm.id);

    return new NextResponse(twiml.toString(), {
      status: 200,
      headers: { 'Content-Type': 'text/xml' },
    });

  } catch (error) {
    console.error('Error handling Twilio SMS webhook:', error);
    
    // CRITICAL: Never send error messages in catch block!
    // If error happens while processing a callback, sending a message creates more callbacks
    // This causes infinite error loops. Always return empty TwiML.
    const twiml = new twilio.twiml.MessagingResponse();
    
    return new NextResponse(twiml.toString(), {
      status: 200,
      headers: { 'Content-Type': 'text/xml' },
    });
  }
}

