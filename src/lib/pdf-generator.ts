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

export async function generateMedicalReportPDF(data: MedicalReportData): Promise<jsPDF> {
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

  // Save the PDF
  const fileName = `medical-report-${data.patientName.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.pdf`;
  pdf.save(fileName);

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