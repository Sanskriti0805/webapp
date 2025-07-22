"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Play, Calendar, Clock, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { useAppointment } from "../../../../../context/AppointmentContext";
import { useRouter } from "next/navigation";

const ConsultationPage: React.FC = () => {
  const [appointments, setAppointments] = useState<AppointmentDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const { setAppointment } = useAppointment();
  const router = useRouter();

  const handleStartConsultation = (appointment: AppointmentDisplay) => {
    console.log("amit----appointmentappointment", appointment);
    setAppointment({
      id: appointment.id,
      patientName: appointment.patientName || "Unknown Patient",
      time: appointment.time,
      date: appointment.date,
      status:
        appointment.status === "completed" ||
        appointment.status === "scheduled" ||
        appointment.status === "in-progress"
          ? appointment.status
          : "scheduled",
      type: "upcoming" as const,
      duration: appointment.duration,
      hasRecording: appointment.hasRecording || false,
      hasReport: appointment.hasReport || false,
    });
    router.push(
      `/doctor/dashboard/appointments/consultation/${appointment.id}`
    );
  };

  useEffect(() => {
    const fetchAppointments = async () => {
      setLoading(true);
      try {
        // Get current doctor
        const doctorRes = await fetch("/api/auth/get-doctor");
        if (!doctorRes.ok) throw new Error("Failed to fetch doctor");
        const doctorData = await doctorRes.json();
        const doctorId = doctorData.data.id;
        // Fetch appointments for this doctor
        const res = await fetch(`/api/doctors/${doctorId}/appointments`);
        if (!res.ok) throw new Error("Failed to fetch appointments");
        const data = await res.json();
        // Map server data to UI format
        const mapped: AppointmentDisplay[] = (data.data || []).map(
          (apt: AppointmentWithPatient) => ({
            id: apt.id,
            patientName:
              apt.patient?.name || apt.guestName || "Unknown Patient",
            time: `${apt.startTime || ""}`,
            date: apt.date ? new Date(apt.date).toLocaleDateString() : "",
            status: apt.status,
            duration: undefined, // Not available in Appointment type
            hasRecording: false, // Not available in Appointment type
            hasReport: false, // Not available in Appointment type
            hasAI: true, // Example, adjust as needed
            features: [
              "Real-time transcription",
              "AI suggested questions",
              "Medical summary",
            ],
          })
        );
        setAppointments(mapped);
      } catch {
        setAppointments([]);
      } finally {
        setLoading(false);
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
          <Link href="/doctor/dashboard/appointments/calendar">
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
            {appointments.length}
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
        ) : appointments.length === 0 ? (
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
            {appointments.map((appointment) => (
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
                        {appointment.hasAI && (
                          <Badge className="bg-green-100 text-green-800 text-xs">
                            <Sparkles className="h-3 w-3 mr-1" />
                            AI Enhanced
                          </Badge>
                        )}
                      </div>

                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleStartConsultation(appointment)}
                        className="w-full sm:w-auto"
                      >
                        <Play className="h-4 w-4 mr-2" />
                        Start Consultation
                      </Button>
                    </div>

                    {/* AI Features Section */}
                    {appointment.features && (
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-xs font-medium text-gray-700 mb-2">
                          AI Features Available:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1">
                          {appointment.features.map((feature, idx) => (
                            <Badge
                              key={idx}
                              variant="outline"
                              className="text-xs justify-center sm:justify-start"
                            >
                              {feature}
                            </Badge>
                          ))}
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
