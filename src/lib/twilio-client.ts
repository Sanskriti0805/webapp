// Twilio Client - Full SMS Integration
import twilio from 'twilio';

export interface SlotOption {
  date: string;
  startTime: string;
  endTime: string;
}

/**
 * Format a slot for display in SMS
 */
function formatSlot(slot: SlotOption): string {
  const date = new Date(slot.date);
  const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
  const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  
  // Convert 24h time to 12h format
  const [hours, minutes] = slot.startTime.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  const timeStr = `${displayHour}:${minutes} ${ampm}`;
  
  return `${dayName}, ${dateStr} at ${timeStr}`;
}

/**
 * Send slot options to patient via SMS using Twilio
 */
export async function sendSlotOptionsMessage(
  phone: string,
  patientName: string,
  doctorName: string,
  slots: SlotOption[],
  offerId: string
): Promise<{ success: boolean; messageSid?: string; error?: string }> {
  
  // Build the message
  let message = `Hi ${patientName},\n\n`;
  message += `${doctorName} has these slots available for you:\n\n`;
  
  slots.forEach((slot, index) => {
    message += `${index + 1}. ${formatSlot(slot)}\n`;
  });
  
  message += `\nReply with the number (1-${slots.length}) to confirm your preferred slot.`;

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !twilioPhoneNumber) {
    console.error('Twilio not configured - Missing credentials');
    console.log('📱 MOCK SMS - Slot Options (Twilio not configured)');
    console.log(`To: ${phone}`);
    console.log(`Message:\n${message}`);
    return {
      success: false,
      error: 'SMS service not configured. Please add Twilio credentials.',
    };
  }

  try {
    const twilioClient = twilio(accountSid, authToken);
    
    const smsResponse = await twilioClient.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to: phone,
    });

    console.log('✅ SMS sent successfully:', smsResponse.sid);
    console.log(`To: ${phone}`);

    return {
      success: true,
      messageSid: smsResponse.sid,
    };
  } catch (error: any) {
    console.error('❌ Error sending Twilio SMS:', error);
    return {
      success: false,
      error: error.message || 'Failed to send SMS',
    };
  }
}

/**
 * Send confirmation message after patient selects a slot using Twilio
 */
export async function sendSlotConfirmationMessage(
  phone: string,
  patientName: string,
  doctorName: string,
  confirmedSlot: SlotOption
): Promise<{ success: boolean; messageSid?: string; error?: string }> {
  
  const message = `Thank you, ${patientName}!\n\nYour appointment on ${formatSlot(confirmedSlot)} with ${doctorName} is confirmed.\n\nOur staff will finalize the booking shortly.`;

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !twilioPhoneNumber) {
    console.error('Twilio not configured - Missing credentials');
    console.log('📱 MOCK SMS - Slot Confirmation (Twilio not configured)');
    console.log(`To: ${phone}`);
    console.log(`Message:\n${message}`);
    return {
      success: false,
      error: 'SMS service not configured.',
    };
  }

  try {
    const twilioClient = twilio(accountSid, authToken);
    
    const smsResponse = await twilioClient.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to: phone,
    });

    console.log('✅ Confirmation SMS sent:', smsResponse.sid);

    return {
      success: true,
      messageSid: smsResponse.sid,
    };
  } catch (error: any) {
    console.error('❌ Error sending confirmation SMS:', error);
    return {
      success: false,
      error: error.message || 'Failed to send SMS',
    };
  }
}

/**
 * Send final booking confirmation after staff completes the booking using Twilio
 */
export async function sendBookingConfirmation(
  phone: string,
  patientName: string,
  doctorName: string,
  appointmentDate: string,
  appointmentTime: string
): Promise<{ success: boolean; messageSid?: string; error?: string }> {
  
  const message = `Hello ${patientName},\n\nYour appointment has been confirmed!\n\nDoctor: ${doctorName}\nDate: ${appointmentDate}\nTime: ${appointmentTime}\n\nWe look forward to seeing you!\n\nThank you!`;

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !twilioPhoneNumber) {
    console.error('Twilio not configured - Missing credentials');
    console.log('📱 MOCK SMS - Booking Confirmation (Twilio not configured)');
    console.log(`To: ${phone}`);
    console.log(`Message:\n${message}`);
    return {
      success: false,
      error: 'SMS service not configured.',
    };
  }

  try {
    const twilioClient = twilio(accountSid, authToken);
    
    const smsResponse = await twilioClient.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to: phone,
    });

    console.log('✅ Booking confirmation SMS sent:', smsResponse.sid);

    return {
      success: true,
      messageSid: smsResponse.sid,
    };
  } catch (error: any) {
    console.error('❌ Error sending booking confirmation SMS:', error);
    return {
      success: false,
      error: error.message || 'Failed to send SMS',
    };
  }
}

/**
 * Check if Twilio is properly configured
 */
export function isTwilioConfigured(): boolean {
  return !!(
    process.env.TWILIO_ACCOUNT_SID && 
    process.env.TWILIO_AUTH_TOKEN && 
    process.env.TWILIO_PHONE_NUMBER
  );
}
