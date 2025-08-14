"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Play, Calendar, Clock, Sparkles, Check, Loader2, Download, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { useAppointment } from "../../../../../context/AppointmentContext";
import { useRouter } from "next/navigation";
import { fetchDoctorAppointments } from "../../../../../store/api/doctorApi";
import { useSelector } from "react-redux";
import { RootState } from "../../../../../store";

const ConsultationPage: React.FC = () => {
  const { data : appointments = [], loading } = useSelector((state: RootState) => state.doctor.doctorAppointments);
  const { setAppointment } = useAppointment();
  const router = useRouter();
  const [downloadingAppointments, setDownloadingAppointments] = useState<Set<string>>(new Set());
  const [emailSending, setEmailSending] = useState<Record<string, { patient: boolean; doctor: boolean }>>({});

  const handleStartConsultation = (appointment: AppointmentDisplay) => {
    setAppointment(appointment);
    router.push(
      `/doctor/dashboard/appointments/consultation/${appointment.id}`
    );
  };

  const handleDownloadSummary = async (appointmentId: string) => {
    try {
      setDownloadingAppointments(prev => new Set(prev).add(appointmentId));
      
      const response = await fetch(`/api/doctors/appointments/${appointmentId}/consultation-summary`);
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to get consultation summary');
      }

      // Download the file using the presigned URL
      const downloadResponse = await fetch(data.presignedUrl);
      if (!downloadResponse.ok) {
        throw new Error('Failed to download file');
      }

      const blob = await downloadResponse.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = data.fileName || `consultation-summary-${appointmentId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      console.log('✅ Consultation summary downloaded successfully');

    } catch (error) {
      console.error('❌ Error downloading consultation summary:', error);
      alert('Failed to download consultation summary. Please try again.');
    } finally {
      setDownloadingAppointments(prev => {
        const newSet = new Set(prev);
        newSet.delete(appointmentId);
        return newSet;
      });
    }
  };

  const sendEmail = async (
    appointmentId: string,
    target: 'patient' | 'doctor'
  ) => {
    try {
      setEmailSending(prev => ({
        ...prev,
        [appointmentId]: { patient: target === 'patient' ? true : prev[appointmentId]?.patient || false, doctor: target === 'doctor' ? true : prev[appointmentId]?.doctor || false }
      }));

      // First, get the summary details (names, emails, presigned URL)
      const summaryRes = await fetch(`/api/doctors/appointments/${appointmentId}/consultation-summary`);
      const summary = await summaryRes.json();
      console.log('summary--------------------', summary)
      if (!summary.success) {
        throw new Error(summary.error || 'Failed to get consultation summary');
      }

      const endpoint = target === 'patient' ? '/api/mail-to-patient' : '/api/mail-to-doctor';
      const payload = {
        patientName: summary.patientName,
        patientEmail: summary.patientEmail || 'no-reply@example.com',
        toEmail: target === 'patient' ? (summary.patientEmail || '') : (summary.doctorEmail || ''),
        presignedUrl: summary.presignedUrl,
        subject: target === 'patient'
          ? `Your Consultation Report - ${summary.patientName}`
          : `Consultation Report for ${summary.patientName}`,
      };

      if (!payload.toEmail) {
        throw new Error('Missing recipient email');
      }

      console.log('payload--------------------', payload)
      
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.error || 'Failed to send email');
      }

      console.log(`✅ Email sent to ${target}`);
     // alert(`Email sent to ${target === 'patient' ? 'patient' : 'you'}.`);

    } catch (error) {
      console.error('❌ Error sending email:', error);
     // alert('Failed to send email. Please try again.');
    } finally {
      setEmailSending(prev => ({
        ...prev,
        [appointmentId]: { patient: target === 'patient' ? false : prev[appointmentId]?.patient || false, doctor: target === 'doctor' ? false : prev[appointmentId]?.doctor || false }
      }));
    }
  };

  useEffect(() => {
    const fetchAppointments = async () => {
      
      try {
        await fetchDoctorAppointments();
      } catch {
        console.log("Error fetching appointments");
      }
    };
    fetchAppointments();
  }, []);

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {/* Mobile-Responsive Header */}
      <div className="space-y-4">
        {/* Title Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold">
              Consultation Management
            </h1>
            <p className="text-gray-600 text-sm lg:text-base">
              Manage your patient consultations
            </p>
          </div>
          <Link href="/doctor/dashboard/appointments">
            <Button variant="outline" className="w-full sm:w-auto">
              <Calendar className="h-4 w-4 mr-2" />
              View Calendar
            </Button>
          </Link>
        </div>
      </div>

      {/* Content Section */}
      <div className="space-y-4">
        {/* Section Header with Count */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <h2 className="text-xl font-semibold">All Consultations</h2>
          <Badge variant="secondary" className="w-fit">
            {appointments?.length}
          </Badge>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading appointments...</p>
            </div>
          </div>
        ) : appointments?.length === 0 ? (
          // Empty State
          <Card className="border-dashed">
            <CardContent className="py-12">
              <div className="text-center space-y-4">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto" />
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No consultations found
                  </h3>
                  <p className="text-gray-600">
                    You don&apos;t have any scheduled consultations yet.
                  </p>
                </div>
                <Link href="/doctor/dashboard/appointments">
                  <Button>View All Appointments</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          // Appointments List - Mobile Optimized
          <div className="space-y-4">
            {appointments?.map((appointment: AppointmentDisplay) => (
              <Card
                key={appointment.id}
                className="border-l-4 border-l-blue-500 hover:shadow-md transition-shadow"
              >
                <CardHeader className="pb-4">
                  <div className="space-y-3">
                    {/* Header Row - Mobile Responsive */}
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-lg lg:text-xl truncate">
                          {appointment.patientName}
                        </CardTitle>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-500 shrink-0">
                        <Clock className="h-4 w-4" />
                        <span>
                          {appointment.time} • {appointment.date}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Status and Features Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className="bg-blue-100 text-blue-800 text-xs">
                          {appointment.status}
                        </Badge>
                        {appointment.mode && (
                          <Badge
                            className={`${appointment.mode === 'video' ? 'bg-purple-100 text-purple-800' : 'bg-yellow-100 text-yellow-800'} text-xs`}
                          >
                            {appointment.mode === 'video' ? 'Video' : 'In-person'}
                          </Badge>
                        )}
                        {appointment.hasAI && (
                          <Badge className="bg-green-100 text-green-800 text-xs">
                            <Sparkles className="h-3 w-3 mr-1" />
                            AI Enhanced
                          </Badge>
                        )}
                      </div>
                      {appointment.status === "completed" ? (
                        <div className="flex flex-col sm:flex-row gap-2">
                          <Badge className="bg-green-100 text-green-800 text-xs">
                            <Check className="h-3 w-3 mr-1" />
                            Completed
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadSummary(appointment.id)}
                            disabled={downloadingAppointments.has(appointment.id)}
                            className="w-full sm:w-auto"
                          >
                            {downloadingAppointments.has(appointment.id) ? (
                              <>
                                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                Downloading...
                              </>
                            ) : (
                              <>
                                <Download className="h-3 w-3 mr-1" />
                                Download Summary
                              </>
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => sendEmail(appointment.id, 'patient')}
                            disabled={!!emailSending[appointment.id]?.patient}
                            className="w-full sm:w-auto"
                          >
                            {emailSending[appointment.id]?.patient ? (
                              <>
                                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                Emailing patient summary...
                              </>
                            ) : (
                              <>
                                <Mail className="h-3 w-3 mr-1" />
                                Email Summary to Patient
                              </>
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => sendEmail(appointment.id, 'doctor')}
                            disabled={!!emailSending[appointment.id]?.doctor}
                            className="w-full sm:w-auto"
                          >
                            {emailSending[appointment.id]?.doctor ? (
                              <>
                                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                Emailing your summary...
                              </>
                            ) : (
                              <>
                                <Mail className="h-3 w-3 mr-1" />
                                Email Summary to Me
                              </>
                            )}
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleStartConsultation(appointment)}
                          className="w-full sm:w-auto"
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Start Consultation
                        </Button>
                      )}
                    </div>

                    {/* AI Features Section */}
                    {appointment.features && (
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-xs font-medium text-gray-700 mb-2">
                          AI Features Available:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1">
                          {appointment.features.map(
                            (feature: string, idx: number) => (
                              <Badge
                                key={idx}
                                variant="outline"
                                className="text-xs justify-center sm:justify-start"
                              >
                                {feature}
                              </Badge>
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ConsultationPage;
