'use client';

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Play, Calendar, Clock, FileText, Volume2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { useAppointment } from "../../../../../context/AppointmentContext";
import { useRouter } from "next/navigation";

interface Appointment {
  id: string;
  patientName: string;
  time: string;
  date: string;
  status: string;
  duration?: string;
  hasRecording?: boolean;
  hasReport?: boolean;
  hasAI?: boolean;
  features?: string[];
}

const ConsultationPage: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const { setAppointment } = useAppointment();
  const router = useRouter();


  const handleStartConsultation = (appointment: Appointment) => {
    console.log('amit----appointmentappointment',appointment)
    setAppointment({
      id: appointment.id,
      patientName: appointment.patientName || "Unknown Patient",
      time: appointment.time,
      date: appointment.date,
      status: (appointment.status === "completed" || appointment.status === "scheduled" || appointment.status === "in-progress") ? appointment.status : "scheduled",
      type: (appointment as any).type || "upcoming",
      duration: appointment.duration,
      hasRecording: appointment.hasRecording || false,
      hasReport: appointment.hasReport || false,
    });
    router.push(`/doctor/dashboard/appointments/consultation/${appointment.id}`);
  };

  useEffect(() => {
    const fetchAppointments = async () => {
      setLoading(true);
      try {
        // Get current doctor
        const doctorRes = await fetch('/api/auth/get-doctor');
        if (!doctorRes.ok) throw new Error('Failed to fetch doctor');
        const doctorData = await doctorRes.json();
        const doctorId = doctorData.data.id;
        // Fetch appointments for this doctor
        const res = await fetch(`/api/doctors/${doctorId}/appointments`);
        if (!res.ok) throw new Error('Failed to fetch appointments');
        const data = await res.json();
        // Map server data to UI format
        const mapped = (data.data || []).map((apt: any) => ({
          id: apt.id,
          patientName: apt.patient?.name || apt.guestName || 'Unknown Patient',
          time: `${apt.startTime || ''}`,
          date: apt.date ? new Date(apt.date).toLocaleDateString() : '',
          status: apt.status,
          duration: apt.duration,
          hasRecording: apt.hasRecording,
          hasReport: apt.hasReport,
          hasAI: true, // Example, adjust as needed
          features: ["Real-time transcription", "AI suggested questions", "Medical summary"],
        }));
        setAppointments(mapped);
      } catch (e) {
        setAppointments([]);
      } finally {
        setLoading(false);
      }
    };
    fetchAppointments();
  }, []);

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Consultation Management</h1>
        <Link href="/doctor/dashboard/appointments/calendar">
          <Button variant="outline">
            <Calendar className="h-4 w-4 mr-2" />
            View Calendar
          </Button>
        </Link>
      </div>
      <div className="grid gap-4">
        <div className="flex items-center space-x-2">
          <h2 className="text-xl font-semibold">All Consultations</h2>
          <Badge variant="secondary">{appointments.length}</Badge>
        </div>
        {loading ? (
          <div>Loading appointments...</div>
        ) : appointments.length === 0 ? (
          <div>No appointments found.</div>
        ) : (
          <div className="grid gap-4">
            {appointments.map((appointment) => (
              <Card key={appointment.id} className="border-l-4 border-l-blue-500">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">
                      {appointment.patientName}
                    </CardTitle>
                    <div className="flex items-center space-x-2 text-sm text-gray-500">
                      <Clock className="h-4 w-4" />
                      <span>
                        {appointment.time} 2 {appointment.date}
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Badge className="bg-blue-100 text-blue-800">
                          {appointment.status}
                        </Badge>
                        {appointment.hasAI && (
                          <Badge className="bg-green-100 text-green-800">
                            <Sparkles className="h-3 w-3 mr-1" />
                            AI Enhanced
                          </Badge>
                        )}
                      </div>

                        <Button variant="default" size="sm" onClick={() => handleStartConsultation(appointment)}>
                        <Play className="h-4 w-4 mr-2" />
                          Start Consultation
                        </Button>
                    </div>
                    {appointment.features && (
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-xs font-medium text-gray-700 mb-2">
                          AI Features Available:
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {appointment.features.map((feature, idx) => (
                            <Badge
                              key={idx}
                              variant="outline"
                              className="text-xs"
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
