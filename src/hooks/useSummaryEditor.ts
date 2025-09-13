import { useState, useCallback } from "react";

// Types
interface SummaryFields {
  chiefComplaint: string;
  historyOfPresentIllness: string;
  pastMedicalHistory: string;
  medications: string;
  allergies: string;
  socialHistory: string;
  reviewOfSystems: string;
  physicalExamination: string;
  assessment: string;
  plan: string;
  followUp: string;
}

interface UseSummaryEditorProps {
  appointmentId?: string;
  onSaveSuccess?: (summary: string) => void;
  onSaveError?: (error: string) => void;
}

export function useSummaryEditor({ 
  appointmentId, 
  onSaveSuccess, 
  onSaveError 
}: UseSummaryEditorProps = {}) {
  const [isSaving, setIsSaving] = useState(false);

  // Parse summary text into structured fields
  const parseSummaryIntoFields = useCallback((summaryText: string): SummaryFields => {
    const fields: SummaryFields = {
      chiefComplaint: "",
      historyOfPresentIllness: "",
      pastMedicalHistory: "",
      medications: "",
      allergies: "",
      socialHistory: "",
      reviewOfSystems: "",
      physicalExamination: "",
      assessment: "",
      plan: "",
      followUp: ""
    };

    // Helper function to clean content by removing headers
    const cleanContent = (content: string, headerPattern: RegExp) => {
      return content
        .replace(headerPattern, '') // Remove the header line
        .replace(/^##\s*.*$/gm, '') // Remove any other markdown headers
        .replace(/^\*\*.*\*\*$/gm, '') // Remove bold headers
        .replace(/^\s*[-•]\s*/gm, '') // Clean up bullet points
        .replace(/^\n+|\n+$/g, '') // Remove leading/trailing newlines
        .trim();
    };

    // Split by headers and process each section
    const sections = summaryText.split(/(?=##\s*[A-Z]|^\*\*[A-Z])/gm);
    
    sections.forEach(section => {
      const lowerSection = section.toLowerCase();
      
      if (lowerSection.includes('chief complaint') || lowerSection.includes('presenting complaint')) {
        fields.chiefComplaint = cleanContent(section, /^##\s*chief complaint.*$/gmi);
      } else if (lowerSection.includes('history of present illness') || lowerSection.includes('hpi')) {
        fields.historyOfPresentIllness = cleanContent(section, /^##\s*history of present illness.*$/gmi);
      } else if (lowerSection.includes('past medical history') || lowerSection.includes('pmh')) {
        fields.pastMedicalHistory = cleanContent(section, /^##\s*past medical history.*$/gmi);
      } else if (lowerSection.includes('medication') || lowerSection.includes('drugs')) {
        fields.medications = cleanContent(section, /^##\s*medications?.*$/gmi);
      } else if (lowerSection.includes('allergies') || lowerSection.includes('allergy')) {
        fields.allergies = cleanContent(section, /^##\s*allergies.*$/gmi);
      } else if (lowerSection.includes('social history') || lowerSection.includes('social')) {
        fields.socialHistory = cleanContent(section, /^##\s*social history.*$/gmi);
      } else if (lowerSection.includes('review of systems') || lowerSection.includes('ros')) {
        fields.reviewOfSystems = cleanContent(section, /^##\s*review of systems.*$/gmi);
      } else if (lowerSection.includes('physical exam') || lowerSection.includes('examination')) {
        fields.physicalExamination = cleanContent(section, /^##\s*physical exam.*$/gmi);
      } else if (lowerSection.includes('assessment') || lowerSection.includes('diagnosis')) {
        fields.assessment = cleanContent(section, /^##\s*assessment.*$/gmi);
      } else if (lowerSection.includes('plan') || lowerSection.includes('treatment')) {
        fields.plan = cleanContent(section, /^##\s*(?:plan|treatment).*$/gmi);
      } else if (lowerSection.includes('follow') || lowerSection.includes('next steps')) {
        fields.followUp = cleanContent(section, /^##\s*follow.*$/gmi);
      }
    });

    // If parsing didn't work well, put everything in assessment (but clean it)
    if (Object.values(fields).every(field => !field.trim())) {
      fields.assessment = summaryText.replace(/^##\s*.*$/gm, '').trim();
    }

    return fields;
  }, []);

  // Reconstruct summary from structured fields
  const reconstructSummaryFromFields = useCallback((fields: SummaryFields): string => {
    let reconstructed = "";
    
    if (fields.chiefComplaint.trim()) {
      reconstructed += `## Chief Complaint\n${fields.chiefComplaint.trim()}\n\n`;
    }
    if (fields.historyOfPresentIllness.trim()) {
      reconstructed += `## History of Present Illness\n${fields.historyOfPresentIllness.trim()}\n\n`;
    }
    if (fields.pastMedicalHistory.trim()) {
      reconstructed += `## Past Medical History\n${fields.pastMedicalHistory.trim()}\n\n`;
    }
    if (fields.medications.trim()) {
      reconstructed += `## Medications\n${fields.medications.trim()}\n\n`;
    }
    if (fields.allergies.trim()) {
      reconstructed += `## Allergies\n${fields.allergies.trim()}\n\n`;
    }
    if (fields.socialHistory.trim()) {
      reconstructed += `## Social History\n${fields.socialHistory.trim()}\n\n`;
    }
    if (fields.reviewOfSystems.trim()) {
      reconstructed += `## Review of Systems\n${fields.reviewOfSystems.trim()}\n\n`;
    }
    if (fields.physicalExamination.trim()) {
      reconstructed += `## Physical Examination\n${fields.physicalExamination.trim()}\n\n`;
    }
    if (fields.assessment.trim()) {
      reconstructed += `## Assessment\n${fields.assessment.trim()}\n\n`;
    }
    if (fields.plan.trim()) {
      reconstructed += `## Plan\n${fields.plan.trim()}\n\n`;
    }
    if (fields.followUp.trim()) {
      reconstructed += `## Follow-up\n${fields.followUp.trim()}\n\n`;
    }
    
    return reconstructed.trim();
  }, []);

  // Save summary to database
  const saveSummaryToDatabase = useCallback(async (summaryText: string): Promise<boolean> => {
    if (!appointmentId) {
      console.error("❌ No appointment ID available for saving summary");
      return false;
    }
    
    try {
      console.log("🌐 Making API call to save summary...");
      console.log("📋 Appointment ID:", appointmentId);
      console.log("📄 Summary length:", summaryText.length);
      
      const response = await fetch("/api/appointments/summary", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appointmentId: appointmentId,
          summary: summaryText,
        }),
      });

      console.log("🌐 API Response status:", response.status);
      
      if (!response.ok) {
        console.error("❌ API response not OK:", response.status, response.statusText);
        return false;
      }

      const data = await response.json();
      console.log("📊 API Response data:", data);
      
      return data.success === true;
    } catch (error) {
      console.error("❌ Error saving summary to database:", error);
      return false;
    }
  }, [appointmentId]);

  // Handle save operation
  const handleSave = useCallback(async (newSummary: string): Promise<void> => {
    try {
      setIsSaving(true);
      console.log("🔄 Starting summary save process...");
      
      if (!newSummary.trim()) {
        const errorMessage = "Please fill in at least one field before saving.";
        onSaveError?.(errorMessage);
        return;
      }
      
      const saved = await saveSummaryToDatabase(newSummary);
      console.log("💾 Save result:", saved);
      
      if (saved) {
        onSaveSuccess?.(newSummary);
      } else {
        onSaveError?.("Error saving summary. Please try again.");
      }
    } catch (error) {
      console.error("❌ Error in handleSave:", error);
      onSaveError?.("Unexpected error occurred. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }, [saveSummaryToDatabase, onSaveSuccess, onSaveError]);

  return {
    isSaving,
    parseSummaryIntoFields,
    reconstructSummaryFromFields,
    handleSave,
  };
}

export type { SummaryFields };
