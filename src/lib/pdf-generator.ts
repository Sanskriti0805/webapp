import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface MedicalReportData {
  patientName: string;
  date: string;
  time: string;
  duration?: string;
  sessionId: string;
  summary: string;
  messages: Array<{
    speaker: string;
    text: string;
    timestamp: number;
  }>;
}

interface AppointmentConfirmationData {
  appointmentId: string;
  doctorName: string;
  date: string;
  time: string;
  endTime: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  amount: number;
  consultationType: string;
  sessionId: string;
  meetingLink?: string;
}

// Helper function to create clinic logo as base64 data for PDF
const createClinicLogoData = (): string => {
  // Create a canvas to draw the clinic logo (heart icon with "MediCare" text)
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (!ctx) return '';
  
  canvas.width = 200;
  canvas.height = 60;
  
  // Clear canvas
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Draw heart icon circle background
  const centerX = 30;
  const centerY = 30;
  const radius = 20;
  
  ctx.fillStyle = '#2563eb'; // blue-600
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
  ctx.fill();
  
  // Draw heart shape (simplified)
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('♥', centerX, centerY + 7);
  
  // Draw "MediCare" text
  ctx.fillStyle = '#2563eb';
  ctx.font = 'bold 24px Arial';
  ctx.textAlign = 'left';
  ctx.fillText('MediCare', 65, 38);
  
  return canvas.toDataURL('image/png');
};

export async function generateAppointmentConfirmationPDF(data: AppointmentConfirmationData): Promise<void> {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 20;
  const lineHeight = 6;
  let yPosition = margin;

  // Add clinic logo at the top
  try {
    const logoData = createClinicLogoData();
    if (logoData) {
      pdf.addImage(logoData, 'PNG', margin, yPosition, 50, 15);
      yPosition += 25;
    }
  } catch (error) {
    console.warn('Failed to add logo to PDF:', error);
    // Continue without logo
  }

  // Header
  pdf.setFontSize(20);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Appointment Confirmation', margin, yPosition);
  yPosition += lineHeight * 2;

  // Add a line separator
  pdf.setLineWidth(0.5);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += lineHeight * 2;

  // Appointment Details Section
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Appointment Details', margin, yPosition);
  yPosition += lineHeight * 1.5;

  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'normal');
  
  // Appointment ID
  pdf.setFont('helvetica', 'bold');
  pdf.text('Appointment ID:', margin, yPosition);
  pdf.setFont('helvetica', 'normal');
  pdf.text(data.appointmentId, margin + 40, yPosition);
  yPosition += lineHeight;

  // Doctor Name
  pdf.setFont('helvetica', 'bold');
  pdf.text('Healthcare Provider:', margin, yPosition);
  pdf.setFont('helvetica', 'normal');
  pdf.text(data.doctorName, margin + 40, yPosition);
  yPosition += lineHeight;

  // Date
  pdf.setFont('helvetica', 'bold');
  pdf.text('Date:', margin, yPosition);
  pdf.setFont('helvetica', 'normal');
  const formattedDate = new Date(data.date).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  pdf.text(formattedDate, margin + 40, yPosition);
  yPosition += lineHeight;

  // Time
  pdf.setFont('helvetica', 'bold');
  pdf.text('Time:', margin, yPosition);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`${data.time} - ${data.endTime} (30 minutes)`, margin + 40, yPosition);
  yPosition += lineHeight;

  // Consultation Type
  pdf.setFont('helvetica', 'bold');
  pdf.text('Consultation Type:', margin, yPosition);
  pdf.setFont('helvetica', 'normal');
  const consultationTypeText = data.consultationType === 'video' 
    ? 'Video Consultation (Remote)' 
    : 'Physical Consultation (In-person)';
  pdf.text(consultationTypeText, margin + 40, yPosition);
  yPosition += lineHeight;

  // Meeting Link
  if (data.meetingLink) {
    pdf.setFont('helvetica', 'bold');
    pdf.text('Meeting Link:', margin, yPosition);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(0, 0, 255); // Blue color for link
    pdf.text(data.meetingLink, margin + 40, yPosition);
    pdf.setTextColor(0, 0, 0); // Reset to black
    yPosition += lineHeight;
  }
  
  yPosition += lineHeight;

  // Patient Information Section
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Patient Information', margin, yPosition);
  yPosition += lineHeight * 1.5;

  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'normal');

  // Patient Name
  pdf.setFont('helvetica', 'bold');
  pdf.text('Name:', margin, yPosition);
  pdf.setFont('helvetica', 'normal');
  pdf.text(data.patientName, margin + 40, yPosition);
  yPosition += lineHeight;

  // Email
  pdf.setFont('helvetica', 'bold');
  pdf.text('Email:', margin, yPosition);
  pdf.setFont('helvetica', 'normal');
  pdf.text(data.patientEmail, margin + 40, yPosition);
  yPosition += lineHeight;

  // Phone
  pdf.setFont('helvetica', 'bold');
  pdf.text('Phone:', margin, yPosition);
  pdf.setFont('helvetica', 'normal');
  pdf.text(data.patientPhone, margin + 40, yPosition);
  yPosition += lineHeight * 2;

  // Payment Information Section
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Payment Information', margin, yPosition);
  yPosition += lineHeight * 1.5;

  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'normal');

  // Amount
  pdf.setFont('helvetica', 'bold');
  pdf.text('Amount Paid:', margin, yPosition);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`$${data.amount}`, margin + 40, yPosition);
  yPosition += lineHeight;

  // Transaction ID
  pdf.setFont('helvetica', 'bold');
  pdf.text('Transaction ID:', margin, yPosition);
  pdf.setFont('helvetica', 'normal');
  pdf.text(data.sessionId, margin + 40, yPosition);
  yPosition += lineHeight * 3;

  // Important Information Section
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Important Information', margin, yPosition);
  yPosition += lineHeight * 1.5;

  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');

  const importantNotes = [
    '• Please arrive 10 minutes before your scheduled appointment time',
    '• Bring a valid photo ID and your insurance card (if applicable)',
    '• You will receive a reminder email 24 hours before your appointment',
    '• To reschedule or cancel, please contact us at least 24 hours in advance',
    '• If you need to cancel, please call us at (555) 123-4567'
  ];

  importantNotes.forEach(note => {
    pdf.text(note, margin, yPosition);
    yPosition += lineHeight;
  });

  yPosition += lineHeight;

  // Footer
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'italic');
  pdf.text(`Generated on: ${new Date().toLocaleString()}`, margin, yPosition);
  
  // Footer at bottom of page
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'normal');
  pdf.text('MediCare - Your Health, Our Priority', margin, pageHeight - 15);
  pdf.text('For questions, contact us at info@medicare.com | (555) 123-4567', margin, pageHeight - 10);

  // Save the PDF
  pdf.save(`appointment-confirmation-${data.appointmentId}.pdf`);
}

export async function generateMedicalReportPDF(data: MedicalReportData, download: boolean = true): Promise<jsPDF> {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 20;
  const lineHeight = 6;
  let yPosition = margin;

  // Helper function to add text with word wrapping
  const addWrappedText = (text: string, x: number, y: number, maxWidth: number, fontSize = 10) => {
    pdf.setFontSize(fontSize);
    const lines = pdf.splitTextToSize(text, maxWidth);
    pdf.text(lines, x, y);
    return y + (lines.length * lineHeight);
  };

  // Helper function to check if we need a new page
  const checkNewPage = (currentY: number, requiredSpace: number = 20) => {
    if (currentY + requiredSpace > pageHeight - margin) {
      pdf.addPage();
      return margin;
    }
    return currentY;
  };

  // Header
  pdf.setFontSize(18);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Medical Consultation Report', margin, yPosition);
  yPosition += lineHeight * 2;

  // Add a line
  pdf.setLineWidth(0.5);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += lineHeight;

  // Patient Information Section
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Patient Information', margin, yPosition);
  yPosition += lineHeight;

  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  yPosition = addWrappedText(`Patient: ${data.patientName}`, margin, yPosition, pageWidth - 2 * margin);
  yPosition = addWrappedText(`Date: ${data.date}`, margin, yPosition, pageWidth - 2 * margin);
  yPosition = addWrappedText(`Time: ${data.time}`, margin, yPosition, pageWidth - 2 * margin);
  yPosition = addWrappedText(`Duration: ${data.duration || 'In Progress'}`, margin, yPosition, pageWidth - 2 * margin);
  yPosition = addWrappedText(`Session ID: ${data.sessionId}`, margin, yPosition, pageWidth - 2 * margin);
  yPosition += lineHeight;

  yPosition = checkNewPage(yPosition);

  // Medical Summary Section
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Medical Summary', margin, yPosition);
  yPosition += lineHeight;

  // Process markdown summary - basic parsing
  let summaryText = data.summary || 'Summary not generated yet';
  
  // Remove markdown headers and format them
  summaryText = summaryText
    .replace(/### (.*?)$/gm, '\n$1:\n')
    .replace(/## (.*?)$/gm, '\n$1:\n')
    .replace(/# (.*?)$/gm, '\n$1:\n')
    .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold markdown
    .replace(/\*(.*?)\*/g, '$1') // Remove italic markdown
    .replace(/- /g, '• ') // Convert bullet points
    .replace(/^\s*$/gm, '') // Remove empty lines
    .trim();

  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  yPosition = addWrappedText(summaryText, margin, yPosition, pageWidth - 2 * margin);
  yPosition += lineHeight;

  yPosition = checkNewPage(yPosition);

  // Full Transcript Section
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Full Transcript', margin, yPosition);
  yPosition += lineHeight;

  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');

  data.messages
    .filter((msg) => msg.text.trim())
    .forEach((message) => {
      yPosition = checkNewPage(yPosition, 15);
      
      const time = new Date(message.timestamp).toLocaleTimeString();
      const speaker = message.speaker;
      const text = message.text;

      // Speaker and time header
      pdf.setFont('helvetica', 'bold');
      pdf.text(`${time} - ${speaker}:`, margin, yPosition);
      yPosition += lineHeight;

      // Message text
      pdf.setFont('helvetica', 'normal');
      yPosition = addWrappedText(text, margin + 5, yPosition, pageWidth - 2 * margin - 5, 9);
      yPosition += lineHeight * 0.5;
    });

  yPosition = checkNewPage(yPosition);

  // Session Statistics Section
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Session Statistics', margin, yPosition);
  yPosition += lineHeight;

  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  yPosition = addWrappedText(`Total Messages: ${data.messages.length}`, margin, yPosition, pageWidth - 2 * margin);
  yPosition = addWrappedText(`Speakers Detected: ${new Set(data.messages.map(m => m.speaker)).size}`, margin, yPosition, pageWidth - 2 * margin);
  yPosition = addWrappedText(`Generated on: ${new Date().toLocaleString()}`, margin, yPosition, pageWidth - 2 * margin);
  yPosition += lineHeight;

  // Footer note
  yPosition = checkNewPage(yPosition);
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'italic');
  pdf.text('This report was generated using AI-powered transcription and medical summarization.', margin, yPosition);

  if(download){
    const fileName = `medical-report-${data.patientName.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.pdf`;
    pdf.save(fileName);
  }
  return pdf;
}

export async function generatePDFFromElement(element: HTMLElement, fileName: string): Promise<void> {
  try {
    // Create canvas from HTML element
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
    });

    const imgData = canvas.toDataURL('image/png');
    
    // Calculate PDF dimensions
    const imgWidth = 210; // A4 width in mm
    const pageHeight = 295; // A4 height in mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let heightLeft = imgHeight;

    const pdf = new jsPDF('p', 'mm', 'a4');
    let position = 0;

    // Add first page
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    // Add additional pages if needed
    while (heightLeft >= 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(fileName);
  } catch (error) {
    console.error('Failed to generate PDF:', error);
    throw new Error('PDF generation failed');
  }
} 