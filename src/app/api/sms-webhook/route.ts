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
    const Body = formData.get('Body') as string; // SMS message content
    const From = formData.get('From') as string; // Sender phone number
    
    console.log('Received SMS webhook:', { From, Body });

    // Create TwiML response
    const twiml = new twilio.twiml.MessagingResponse();

    if (!From || !Body) {
      twiml.message('Invalid request format.');
      return new NextResponse(twiml.toString(), {
        status: 400,
        headers: { 'Content-Type': 'text/xml' },
      });
    }

    // 1️⃣ Find the patient form by phone number (not patient table)
    const patientForm = await prisma.patientFormSubmission.findFirst({
      where: { phone: From },
      orderBy: { createdAt: 'desc' },
    });

    if (!patientForm) {
      console.log('No patient form found for phone:', From);
      twiml.message('We could not find your information. Please contact our office directly.');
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
      console.log('No pending slot offer found for patient form:', patientForm.id);
      twiml.message('No pending slot options found. Please contact our office if you need assistance.');
      return new NextResponse(twiml.toString(), {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      });
    }

    // Check if offer is expired
    if (offer.expiresAt && new Date(offer.expiresAt) < new Date()) {
      twiml.message('Sorry, these slot options have expired. Please contact our office to reschedule.');
      return new NextResponse(twiml.toString(), {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      });
    }

    // 3️⃣ Parse patient's SMS reply (e.g. "1", "2", "Slot 1")
    const selectedSlot = parseSlotFromMessage(Body, offer.slots as any[]);

    if (!selectedSlot) {
      console.log('Could not parse slot selection from message:', Body);
      twiml.message(
        `Sorry, I couldn't understand your selection. Please reply with a number from 1 to ${(offer.slots as any[]).length}.`
      );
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
    
    const twiml = new twilio.twiml.MessagingResponse();
    twiml.message('Sorry, something went wrong while processing your request. Please contact our office directly.');
    
    return new NextResponse(twiml.toString(), {
      status: 200,
      headers: { 'Content-Type': 'text/xml' },
    });
  }
}

