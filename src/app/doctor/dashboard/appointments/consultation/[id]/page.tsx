"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownDisplay } from "@/components/ui/markdown-display";
import { MuscleInfoModal } from "@/components/ui/muscle-info-modal";
import { useAppointment } from "@/context/AppointmentContext";
import { useDeepgramStreaming } from "@/hooks/use-deepgram-streaming";
import { generateMedicalReportPDF } from "@/lib/pdf-generator";
import { cn } from "@/lib/utils";
import DoctorVideoTile, {
  DoctorVideoTileRef,
} from "@/components/video/DoctorVideoTile";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Clock,
  Download,
  FileText,
  Loader2,
  MapPin,
  MessageSquare,
  Mic,
  Sparkles,
  Square,
  Stethoscope,
  User,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

// Animation variants
const pageVariants = {
  initial: { opacity: 0, y: 20 },
  in: { opacity: 1, y: 0 },
  out: { opacity: 0, y: -20 },
};

const pageTransition = {
  type: "tween" as const,
  ease: "anticipate" as const,
  duration: 0.4,
};

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.3,
    },
  },
};

const buttonHoverVariants = {
  hover: {
    scale: 1.02,
    transition: {
      duration: 0.2,
    },
  },
  tap: {
    scale: 0.98,
    transition: {
      duration: 0.1,
    },
  },
};

interface QuestionCategory {
  id: string;
  category: string;
  questions: string[];
}

interface ConsultationPageProps {
  params: Promise<{ id: string }>;
}

export default function ConsultationPage({ params }: ConsultationPageProps) {
  const { appointment, setAppointment } = useAppointment();
  const [isValidating, setIsValidating] = useState(true);
  const [summary, setSummary] = useState<string>("");
  const [suggestedQuestions, setSuggestedQuestions] = useState<
    QuestionCategory[]
  >([]);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [currentAudioTime, setCurrentAudioTime] = useState<number>(0);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoTileRef = useRef<DoctorVideoTileRef | null>(null);
  const [consultationStartTime, setConsultationStartTime] = useState<
    number | null
  >(null);
  const [currentPlayingMessageId, setCurrentPlayingMessageId] = useState<
    string | null
  >(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const [autoScrollEnabled, setAutoScrollEnabled] = useState(true);
  const [isUserScrolling, setIsUserScrolling] = useState(false);

  // Add new state for PDF handling
  const [uploadedPdfUuid, setUploadedPdfUuid] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [pdfGenerationMessage, setPdfGenerationMessage] = useState<string>("");

  const [awsEntities, setAwsEntities] = useState<{ Text: string }[]>([]);
  const [muscleTerms, setMuscleTerms] = useState<string[]>([]);
  const [qdrantResults, setQdrantResults] = useState<
    { muscle_name?: string; score?: number }[]
  >([]);
  const [muscleInfoModalOpen, setMuscleInfoModalOpen] = useState(false);
  const [selectedMuscleName, setSelectedMuscleName] = useState<string | null>(
    null
  );
  const [selectedMuscleData, setSelectedMuscleData] = useState<{
    muscle_name?: string;
    description?: string;
    s3_url?: string;
    imageData?: string;
    presignedUrl?: string;
    score?: number;
    [key: string]: unknown;
  } | null>(null);

  const [isCancellationInProgress, setIsCancellationInProgress] =
    useState<boolean>(false);

  const [recordingState, setRecordingState] = useState<
    "stopped" | "recording" | "paused"
  >("stopped");

  // Validate and fetch appointment data
  const validateAppointment = async () => {
    try {
      const { id } = await params;

      // First get the current doctor ID
      const doctorResponse = await fetch("/api/auth/get-doctor");
      if (!doctorResponse.ok) {
        throw new Error("Failed to fetch doctor info");
      }
      const doctorData = await doctorResponse.json();
      const doctorId = doctorData.data.id;

      // Fetch all appointments for this doctor and find the one with matching ID
      const response = await fetch(`/api/doctors/${doctorId}/appointments`);
      if (!response.ok) {
        throw new Error("Failed to fetch appointments");
      }

      const data = await response.json();
      if (data.success && data.data) {
        const appointmentData = data.data.find((apt: any) => apt.id === id);
        if (appointmentData) {
          console.log("📋 Found appointment data:", appointmentData);
          // Store the full appointment data with IDs for later use
          setAppointment({
            ...appointmentData,
            // Add the IDs we need for file upload
            patientId: appointmentData.patientId,
            doctorId: appointmentData.doctorId,
          });
        } else {
          throw new Error("Appointment not found");
        }
      } else {
        throw new Error("Invalid appointments data");
      }
    } catch (error) {
      console.error("Error validating appointment:", error);
    } finally {
      setIsValidating(false);
    }
  };

  const {
    isRecording,
    connectionStatus,
    messages,
    currentSpeaker,
    interimText,
    speechDetected,
    error: streamingError,
    recordedAudio,
    startStreaming,
    stopStreaming,
    clearMessages,
    metadata,
  } = useDeepgramStreaming({
    onSpeechStarted: () => {
      console.log("🎤 Speech detection started");
    },
    onUtteranceEnd: (data) => {
      console.log("🔚 Utterance ended:", data.transcript);
    },
    onSpeakerChange: (speaker, speakerId) => {
      console.log("👤 Speaker changed to:", speaker, "ID:", speakerId);
    },
    onError: (error) => {
      console.error("❌ Streaming error:", error);
    },
    onMetadata: (meta) => {
      console.log("📊 Received metadata:", meta);
    },
    messageBufferMs: 4500,
    enableInterimResults: true,
    minConfidenceThreshold: 0.6,
  });

  const [aiMedicalSummaryActive, setAiMedicalSummaryActive] = useState(false);
  const [consultationEnded, setConsultationEnded] = useState(false);

  // Call validateAppointment when component mounts
  useEffect(() => {
    validateAppointment();
  }, []);

  const generateQuestions = useCallback(
    async (
      finalMessages?: Array<{
        id: string;
        speaker: string;
        text: string;
        timestamp: number;
        isInterim?: boolean;
        confidence?: number;
      }>
    ) => {
      if (!finalMessages || finalMessages.length === 0) return;

      try {
        setIsGeneratingQuestions(true);
        const messagesText = finalMessages
          .map((msg) => `${msg.speaker}: ${msg.text}`)
          .join("\n");

        const response = await fetch("/api/generate-questions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            transcript: messagesText,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to generate questions");
        }

        const data = await response.json();
        setSuggestedQuestions(data.questions || []);
      } catch (error) {
        console.error("Error generating questions:", error);
      } finally {
        setIsGeneratingQuestions(false);
      }
    },
    []
  );

  const startConsultation = async () => {
    if (recordingState === "paused") {
      console.log("▶️ Resuming consultation...");
      setRecordingState("recording");
      await startStreaming();
    } else {
      console.log(
        "▶️ Starting new consultation with enhanced Deepgram streaming..."
      );
      // Only set start time for completely new consultations
      if (!consultationStartTime) {
        setConsultationStartTime(Date.now());
      }
      setRecordingState("recording");
      await startStreaming();
    }
  };

  // Auto-generate questions when there are enough messages
  useEffect(() => {
    // Only generate questions if consultation is active and we have enough messages
    if (
      !consultationEnded &&
      recordingState !== "stopped" &&
      messages.length >= 3 &&
      !isGeneratingQuestions &&
      suggestedQuestions.length === 0
    ) {
      console.log("🤖 Auto-generating AI suggestions...");
      generateQuestions(messages);
    }
  }, [
    messages.length, // Only depend on length, not the entire messages array
    recordingState,
    consultationEnded,
    isGeneratingQuestions,
    suggestedQuestions.length,
    generateQuestions,
  ]);

  const pauseRecording = () => {
    console.log("⏸️ Pausing recording...");
    setRecordingState("paused");
    stopStreaming(); // Deepgram doesn't support pause, so we stop
  };

  const stopRecording = () => {
    console.log("⏹️ Stopping recording permanently...");
    setRecordingState("stopped");
    stopStreaming();
  };

  const endConsultation = async () => {
    setIsCancellationInProgress(true);
    console.log("⏹️ Ending consultation...");
    setRecordingState("stopped");
    stopStreaming();
    setConsultationEnded(true);

    setAiMedicalSummaryActive(true);

    // Automatically end the video call
    if (videoTileRef.current) {
      console.log("📞 Ending video call automatically...");
      videoTileRef.current.endCall();
    }

    setIsGeneratingPdf(true); // This will disable buttons

    // Generate final summary and PDF
    if (messages.length > 0) {
      try {
        setIsGeneratingPdf(true);
        setPdfGenerationMessage(
          "Generating your medical report, please wait..."
        );

        const resSummary = await generateSummary();
        console.log("🔍 Summary generated:", resSummary);

        // Set the summary in the component state so it's visible in the UI
        setSummary(resSummary);

        setPdfGenerationMessage("Creating PDF report...");

        // Generate PDF
        const pdf = await generateMedicalReportPDF(
          {
            patientName: appointment?.patientName || "",
            date: appointment?.date || "",
            time: appointment?.time || "",
            duration: appointment?.duration || "N/A",
            sessionId: `session-${Date.now()}`,
            summary: resSummary,
            messages: messages.map((msg) => ({
              speaker: msg.speaker,
              text: msg.text,
              timestamp: msg.timestamp,
            })),
          },
          false
        );

        setPdfGenerationMessage("Uploading report to secure storage...");
        setIsGeneratingPdf(false);
        setIsUploadingPdf(true);

        // Convert PDF to blob
        const pdfBlob = pdf.output("blob");
        const patientName = appointment?.patientName || "patient";
        const fileName = `medical-report-${patientName.replace(/\s+/g, "-").toLowerCase()}-${Date.now()}.pdf`;

        // Step 1: Get presigned upload URL
        const uploadUrlResponse = await fetch(
          "/api/files/generate-upload-url",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              fileName: fileName,
              fileSize: pdfBlob.size,
              mimeType: "application/pdf",
              patientId: (appointment as any)?.patientId || undefined,
              doctorId: (appointment as any)?.doctorId || undefined,
              category: "medical-report",
              tenantId: "default",
            }),
          }
        );

        if (!uploadUrlResponse.ok) {
          throw new Error("Failed to get upload URL");
        }

        const uploadUrlData = await uploadUrlResponse.json();
        const {
          upload: { presignedUrl: uploadUrl, uuid: fileUuid },
        } = uploadUrlData;

        // Step 2: Upload PDF to S3
        const uploadResponse = await fetch(uploadUrl, {
          method: "PUT",
          body: pdfBlob,
          headers: {
            "Content-Type": "application/pdf",
          },
        });

        if (!uploadResponse.ok) {
          throw new Error("Failed to upload PDF");
        }

        // Step 3: Update file status
        const statusResponse = await fetch("/api/files/update-status", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            uuid: fileUuid,
            isUpdated: true,
          }),
        });

        if (!statusResponse.ok) {
          console.warn("Failed to update file status");
        }

        setUploadedPdfUuid(fileUuid);
        setPdfGenerationMessage("Report generated and uploaded successfully!");

        // Update appointment with consultation summary file UUID
        if (appointment) {
          await updateAppointmentStatus("completed", fileUuid);
        }
      } catch (error) {
        console.error("Error generating PDF:", error);
        setPdfGenerationMessage(
          `Error generating PDF: ${error instanceof Error ? error.message : "Unknown error"}`
        );
      } finally {
        setIsGeneratingPdf(false);
        setIsUploadingPdf(false);
        setIsCancellationInProgress(false);
      }
    }
  };

  const downloadAudio = () => {
    if (recordedAudio) {
      const url = URL.createObjectURL(recordedAudio);
      const a = document.createElement("a");
      a.href = url;
      a.download = `consultation-audio-${appointment?.patientName || "patient"}-${Date.now()}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const playAudio = async () => {
    if (audioRef.current && recordedAudio) {
      try {
        await audioRef.current.play();
      } catch (error) {
        console.error("Error playing audio:", error);
      }
    }
  };

  const pauseAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  const seekToTime = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const generateSummary = async () => {
    if (messages.length === 0) return "No conversation to summarize.";

    try {
      const messagesText = messages
        .map((msg) => `${msg.speaker}: ${msg.text}`)
        .join("\n");

      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          transcript: messagesText,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate summary");
      }

      const data = await response.json();
      const summaryText = data.summary || "Summary generation failed.";
      setSummary(summaryText);
      return summaryText;
    } catch (error) {
      console.error("Error generating summary:", error);
      return "Error generating summary.";
    }
  };

  const downloadTranscript = () => {
    if (messages.length === 0) return;

    const transcript = messages
      .map((msg) => `${msg.speaker}: ${msg.text}`)
      .join("\n\n");

    const blob = new Blob([transcript], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `consultation-transcript-${appointment?.patientName || "patient"}-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const updateAppointmentStatus = async (
    status: string,
    consultationSummaryFileUuid?: string
  ) => {
    if (!appointment) return;

    try {
      const response = await fetch(`/api/appointments/${appointment.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status,
          consultationSummaryFileUuid,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update appointment status");
      }

      // Update local appointment state
      setAppointment({
        ...appointment,
        status,
        consultationSummaryFileUuid,
      });
    } catch (error) {
      console.error("Error updating appointment status:", error);
    }
  };

  const downloadMedicalReport = async () => {
    if (!uploadedPdfUuid) return;

    try {
      setIsDownloadingPdf(true);
      const response = await fetch(`/api/files/get-presigned-url`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          uuid: uploadedPdfUuid,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get download URL");
      }

      const data = await response.json();
      const downloadUrl = data.presignedUrl;

      // Create a temporary link and trigger download
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `medical-report-${appointment?.patientName || "patient"}-${Date.now()}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      // Reset download state after a short delay to ensure download starts
      setTimeout(() => {
        setIsDownloadingPdf(false);
      }, 1000);
    } catch (error) {
      console.error("Error downloading medical report:", error);
      alert("Failed to download medical report. Please try again.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const isConsultationCompleted = () => {
    return appointment?.status === "completed";
  };

  const handleMuscleClick = (muscleName: string) => {
    const normalize = (str: string) =>
      str
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .replace(/\s+/g, "");

    const normalizedQuery = normalize(muscleName);
    const muscleData = qdrantResults.find(
      (result) => normalize(result.muscle_name || "") === normalizedQuery
    );

    console.log("🟢 Found muscle data:", muscleData);

    setSelectedMuscleName(muscleName);
    setSelectedMuscleData(
      muscleData
        ? (muscleData as {
            muscle_name?: string;
            description?: string;
            s3_url?: string;
            imageData?: string;
            presignedUrl?: string;
            score?: number;
            [key: string]: unknown;
          })
        : null
    );
    setMuscleInfoModalOpen(true);
  };

  // Debug modal state changes
  useEffect(() => {
    console.log(
      "🔍 Modal state changed - open:",
      muscleInfoModalOpen,
      "selectedMuscleName:",
      selectedMuscleName
    );
  }, [muscleInfoModalOpen, selectedMuscleName]);

  if (isValidating) {
    return (
      <motion.div
        className="flex items-center justify-center min-h-screen"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <Loader2 className="h-8 w-8 animate-spin" />
      </motion.div>
    );
  }

  if (!appointment) {
    return (
      <motion.div
        className="flex items-center justify-center min-h-screen"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <motion.div
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          </motion.div>
          <h2 className="text-xl font-semibold mb-2">Appointment Not Found</h2>
          <p className="text-gray-600 mb-4">
            The requested appointment could not be found.
          </p>
          <Link href="/doctor/dashboard/appointments">
            <motion.div
              variants={buttonHoverVariants}
              whileHover="hover"
              whileTap="tap"
            >
              <Button>Back to Appointments</Button>
            </motion.div>
          </Link>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="py-4 px-4 md:py-6 md:px-6 lg:py-8 lg:px-0 space-y-4 md:space-y-6 lg:space-y-8 max-w-full overflow-x-hidden"
      variants={pageVariants}
      initial="initial"
      animate="in"
      exit="out"
      transition={pageTransition}
    >
      {/* Mobile-Responsive Header */}
      <div className="space-y-3 md:space-y-4">
        {/* Desktop Header Layout */}
        <div className="hidden lg:flex lg:items-center lg:justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/doctor/dashboard/appointments/consultation">
              <motion.div
                variants={buttonHoverVariants}
                whileHover="hover"
                whileTap="tap"
              >
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
              </motion.div>
            </Link>
            <div>
              <h1 className="text-2xl xl:text-3xl font-bold">
                Consultation with {appointment.patientName}
              </h1>
              <p className="text-gray-600">
                {appointment.date} at {appointment.time}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4 xl:space-x-6">
            <div className="flex items-center space-x-2">
              <Badge
                variant={
                  appointment.status === "completed" ? "default" : "secondary"
                }
                className={cn(
                  "flex items-center",
                  appointment.status === "completed" &&
                    "bg-green-500 text-white"
                )}
              >
                {appointment.status === "completed" ? (
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-white rounded-full" />
                    <span>Completed</span>
                  </div>
                ) : (
                  appointment.status
                )}
              </Badge>
            </div>
          </div>
        </div>

        {/* Mobile & Tablet Header Layout */}
        <div className="lg:hidden space-y-3">
          {/* Navigation and Back Button */}
          <div className="flex items-center justify-between">
            <Link href="/dashboard/appointments">
              <motion.div
                variants={buttonHoverVariants}
                whileHover="hover"
                whileTap="tap"
              >
                <Button variant="ghost" size="sm" className="h-9">
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  <span className="hidden md:inline">Back</span>
                </Button>
              </motion.div>
            </Link>

            {/* Status Badges - Mobile */}
            <div className="flex items-center space-x-1 md:space-x-2">
              <Badge
                variant={
                  appointment.status === "completed" ? "default" : "secondary"
                }
                className={cn(
                  "text-xs px-2 py-1",
                  appointment.status === "completed" &&
                    "bg-green-500 text-white"
                )}
              >
                {appointment.status === "completed" ? (
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-white rounded-full" />
                    <span>Completed</span>
                  </div>
                ) : (
                  appointment.status
                )}
              </Badge>
            </div>
          </div>

          {/* Title Section - Mobile */}
          <div className="space-y-1">
            <h1 className="text-lg md:text-xl xl:text-2xl font-bold leading-tight">
              Consultation with {appointment.patientName}
            </h1>
            <p className="text-gray-600 text-sm">
              {appointment.date} at {appointment.time}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Column - Video/Physical Consultation */}
        <div className="xl:col-span-1">
          {appointment.consultationType === "video" ? (
            <DoctorVideoTile
              ref={videoTileRef}
              appointmentId={appointment.id}
              patientName={appointment.patientName}
              doctorName="Dr. Smith"
              isConsultationCompleted={
                isConsultationCompleted() || isCancellationInProgress
              }
              onCallStart={startConsultation}
              onCallEnd={stopRecording}
            />
          ) : (
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-blue-600" />
                  Physical Consultation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin className="h-4 w-4" />
                    <span>In-person consultation at your clinic</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <User className="h-4 w-4" />
                    <span>Patient: {appointment.patientName}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock className="h-4 w-4" />
                    <span>Time: {appointment.time}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="h-4 w-4" />
                    <span>Date: {appointment.date}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Middle Column - Transcription Controls */}
        <div className="xl:col-span-1">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mic className="h-5 w-5" />
                Transcription Controls
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 gap-4">
              {/* Main Control Button */}
              <div className="text-center">
                {appointment.consultationType === "video" ? (
                  <motion.div
                    variants={buttonHoverVariants}
                    whileHover="hover"
                    whileTap="tap"
                  >
                    <Button
                      onClick={startConsultation}
                      disabled={
                        connectionStatus === "connecting" ||
                        isConsultationCompleted() ||
                        isGeneratingPdf ||
                        isUploadingPdf ||
                        isRecording
                      }
                      size="lg"
                      className="w-full h-12 text-lg font-semibold"
                    >
                      {connectionStatus === "connecting" ? (
                        <>
                          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                          Connecting...
                        </>
                      ) : isRecording ? (
                        <>
                          <div className="w-3 h-3 bg-white rounded-full animate-pulse mr-2" />
                          Recording...
                        </>
                      ) : (
                        <>
                          <Mic className="h-5 w-5 mr-2" />
                          Start Consultation
                        </>
                      )}
                    </Button>
                  </motion.div>
                ) : (
                  <motion.div
                    variants={buttonHoverVariants}
                    whileHover="hover"
                    whileTap="tap"
                  >
                    <Button
                      onClick={startConsultation}
                      disabled={
                        connectionStatus === "connecting" ||
                        isConsultationCompleted() ||
                        isGeneratingPdf ||
                        isUploadingPdf ||
                        isRecording
                      }
                      size="lg"
                      className="w-full h-12 text-lg font-semibold"
                    >
                      {connectionStatus === "connecting" ? (
                        <>
                          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                          Connecting...
                        </>
                      ) : isRecording ? (
                        <>
                          <div className="w-3 h-3 bg-white rounded-full animate-pulse mr-2" />
                          Recording...
                        </>
                      ) : (
                        <>
                          <Mic className="h-5 w-5 mr-2" />
                          Start Recording
                        </>
                      )}
                    </Button>
                  </motion.div>
                )}
              </div>

              {/* Status Indicators */}
              <div className="space-y-2">
                {speechDetected && (
                  <div className="flex items-center gap-2 text-blue-600 text-sm">
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" />
                    <span>Speech detected</span>
                  </div>
                )}
                {currentSpeaker && (
                  <Badge variant="outline" className="w-full justify-center">
                    Speaking: {currentSpeaker}
                  </Badge>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <Button
                  onClick={stopRecording}
                  disabled={
                    !isRecording ||
                    isConsultationCompleted() ||
                    isGeneratingPdf ||
                    isUploadingPdf
                  }
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  <Square className="h-4 w-4 mr-2" />
                  Stop Recording
                </Button>

                <Button
                  onClick={endConsultation}
                  disabled={
                    !consultationStartTime ||
                    isConsultationCompleted() ||
                    isGeneratingPdf ||
                    isUploadingPdf
                  }
                  variant="destructive"
                  size="sm"
                  className="w-full"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  End Consultation
                </Button>
              </div>

              {/* Utility Actions */}
              <div className="flex gap-2">
                <Button
                  onClick={clearMessages}
                  variant="outline"
                  size="sm"
                  disabled={
                    messages.length === 0 ||
                    isConsultationCompleted() ||
                    isGeneratingPdf ||
                    isUploadingPdf
                  }
                  className="flex-1"
                >
                  Clear
                </Button>
                <Button
                  onClick={() => generateQuestions(messages)}
                  variant="outline"
                  size="sm"
                  disabled={
                    messages.length === 0 ||
                    isConsultationCompleted() ||
                    isGeneratingPdf ||
                    isUploadingPdf ||
                    isGeneratingQuestions ||
                    consultationEnded
                  }
                  className="flex-1"
                >
                  {isGeneratingQuestions ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4 mr-1" />
                  )}
                  {isGeneratingQuestions ? "Generating..." : "AI Questions"}
                </Button>
                <Button
                  onClick={downloadTranscript}
                  variant="outline"
                  size="sm"
                  disabled={
                    messages.length === 0 ||
                    isConsultationCompleted() ||
                    isGeneratingPdf ||
                    isUploadingPdf
                  }
                  className="flex-1"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Download
                </Button>
              </div>

              {/* Error Display */}
              {streamingError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                    <span className="text-red-700 text-sm">
                      {streamingError}
                    </span>
                  </div>
                </div>
              )}

              {/* Interim Results Display */}
              {interimText && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="flex items-start space-x-2">
                    <Volume2 className="h-4 w-4 text-blue-500 animate-pulse flex-shrink-0 mt-0.5" />
                    <span className="text-blue-700 text-sm italic break-words">
                      Interim: &quot;{interimText}&quot;
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI Suggestions */}
          {(isRecording ||
            recordingState !== "stopped" ||
            suggestedQuestions.length > 0) && (
            <Card className="h-fit mt-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5" />
                  AI Suggestions
                </CardTitle>
              </CardHeader>
              <CardContent>
                {suggestedQuestions.length > 0 ? (
                  <div className="space-y-3">
                    {suggestedQuestions.map((category, index: number) => (
                      <motion.div
                        key={category.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="border rounded-lg p-3"
                      >
                        <h4 className="font-medium text-sm mb-2">
                          {category.category}
                        </h4>
                        <div className="space-y-1">
                          {category.questions.map(
                            (question: string, qIndex: number) => (
                              <motion.div
                                key={qIndex}
                                whileHover={{ scale: 1.01 }}
                                className="text-sm text-gray-600 p-2 bg-gray-50 rounded cursor-pointer hover:bg-gray-100 transition-colors break-words"
                                onClick={() => {
                                  navigator.clipboard.writeText(question);
                                }}
                              >
                                {question}
                              </motion.div>
                            )
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-gray-500 py-6">
                    <Sparkles className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">
                      {isGeneratingQuestions ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Generating AI suggestions...</span>
                        </span>
                      ) : messages.length === 0 ? (
                        "AI suggestions will appear as the conversation develops"
                      ) : (
                        "Analyzing conversation for relevant suggestions..."
                      )}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Messages and AI Summary */}
        <div className="xl:col-span-1">
          {aiMedicalSummaryActive ? (
            <Card className="h-fit">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  AI Medical Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {/* PDF Generation Status */}
                  {(isGeneratingPdf || isUploadingPdf) && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <div className="flex items-center space-x-2">
                        <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
                        <span className="text-blue-700 text-sm font-medium">
                          {pdfGenerationMessage || "Processing..."}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* PDF Generation Error */}
                  {pdfGenerationMessage &&
                    !isGeneratingPdf &&
                    !isUploadingPdf &&
                    pdfGenerationMessage.includes("Error") && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <div className="flex items-center space-x-2">
                          <AlertCircle className="h-4 w-4 text-red-600" />
                          <span className="text-red-700 text-sm">
                            {pdfGenerationMessage}
                          </span>
                        </div>
                      </div>
                    )}

                  {/* PDF Generation Success */}
                  {pdfGenerationMessage &&
                    !isGeneratingPdf &&
                    !isUploadingPdf &&
                    !pdfGenerationMessage.includes("Error") && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 bg-green-600 rounded-full" />
                          <span className="text-green-700 text-sm">
                            {pdfGenerationMessage}
                          </span>
                        </div>
                      </div>
                    )}

                  {/* Consultation Completed Message */}
                  {isConsultationCompleted() && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-blue-600 rounded-full" />
                        <span className="text-blue-700 text-sm font-medium">
                          Consultation completed.
                        </span>
                      </div>
                    </div>
                  )}

                  {!summary ? (
                    <p className="text-sm text-gray-500">
                      End the consultation to generate a summary
                    </p>
                  ) : (
                    <>
                      <motion.div
                        variants={buttonHoverVariants}
                        whileHover="hover"
                        whileTap="tap"
                      >
                        <Button
                          onClick={downloadMedicalReport}
                          disabled={!uploadedPdfUuid || isDownloadingPdf}
                          className="w-full h-9 text-sm"
                        >
                          {isDownloadingPdf ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Downloading...
                            </>
                          ) : (
                            <>
                              <Download className="h-4 w-4 mr-2" />
                              Download Medical Report
                            </>
                          )}
                        </Button>
                      </motion.div>

                      <div className="mt-4">
                        <MarkdownDisplay content={summary} />
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="h-fit">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Live Conversation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {messages.length === 0 ? (
                    <div className="text-center text-gray-500 py-8">
                      <Mic className="h-12 w-12 mx-auto mb-4 opacity-30" />
                      <p className="text-sm">
                        Ready for Real-time Transcription.
                      </p>
                      <p className="text-xs text-gray-400 mt-2">
                        Click &apos;Start Recording&apos; to begin live
                        transcription with:
                      </p>
                      <ul className="text-xs text-gray-400 mt-2 space-y-1">
                        <li>• Advanced speaker detection</li>
                        <li>• Real-time interim results</li>
                        <li>• Voice activity detection</li>
                        <li>• Smart endpointing</li>
                        <li>• Medical vocabulary optimization</li>
                      </ul>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {messages.map((message, index) => (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className={cn(
                            "p-3 rounded-lg",
                            message.speaker === "Doctor"
                              ? "bg-blue-50 border border-blue-200"
                              : "bg-gray-50 border border-gray-200"
                          )}
                        >
                          <div className="flex items-start justify-between mb-2">
                            <span
                              className={cn(
                                "text-xs font-medium px-2 py-1 rounded-full",
                                message.speaker === "Doctor"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-gray-100 text-gray-700"
                              )}
                            >
                              {message.speaker}
                            </span>
                            <span className="text-xs text-gray-500">
                              {new Date(message.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-800">
                            {message.text}
                          </p>
                          {message.confidence && (
                            <div className="mt-2 text-xs text-gray-500">
                              Confidence: {Math.round(message.confidence * 100)}
                              %
                            </div>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Muscle Info Modal */}
      <MuscleInfoModal
        open={muscleInfoModalOpen}
        onOpenChange={setMuscleInfoModalOpen}
        muscleName={selectedMuscleName}
        muscleData={selectedMuscleData}
      />
    </motion.div>
  );
}
