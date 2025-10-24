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

    console.log('Twilio webhook received:', { from, body, messageSid });

    if (!from || !body) {
      return new NextResponse('Invalid webhook data', { status: 400 });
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
    const slots = slotOffer.slots as SlotOption[];

    // Parse the user's reply (expecting a number)
    const userChoice = parseInt(body.trim(), 10);

    if (isNaN(userChoice) || userChoice < 1 || userChoice > slots.length) {
      console.log('Invalid slot selection:', body);
      // Could send an error message back to user here
      return new NextResponse('Invalid selection', { status: 200 });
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

