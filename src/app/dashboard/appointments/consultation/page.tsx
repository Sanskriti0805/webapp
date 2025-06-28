import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Play,
  Calendar,
  Clock,
  FileText,
  Volume2,
  Sparkles,
} from "lucide-react";

const ConsultationPage: React.FC = () => {
  // Mock appointment data with past and upcoming appointments
  const pastAppointments = [
    {
      id: "1",
      patientName: "John Doe",
      time: "10:00 AM",
      date: "Dec 20, 2024",
      status: "completed",
      duration: "45 min",
      hasRecording: true,
      hasReport: true,
    },
    {
      id: "3",
      patientName: "Alice Johnson",
      time: "2:30 PM",
      date: "Dec 19, 2024",
      status: "completed",
      duration: "30 min",
      hasRecording: true,
      hasReport: true,
    },
  ];

  const upcomingAppointments = [
    {
      id: "2",
      patientName: "Jane Smith",
      time: "11:30 AM",
      date: "Today",
      status: "scheduled",
      hasAI: true,
      features: [
        "Real-time transcription",
        "AI suggested questions",
        "Medical summary",
      ],
    },
    {
      id: "4",
      patientName: "Bob Wilson",
      time: "3:00 PM",
      date: "Tomorrow",
      status: "scheduled",
      hasAI: true,
      features: [
        "Real-time transcription",
        "AI suggested questions",
        "Medical summary",
      ],
    },
  ];

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Consultation Management</h1>
        <Link href="/dashboard/appointments/calendar">
          <Button variant="outline">
            <Calendar className="h-4 w-4 mr-2" />
            View Calendar
          </Button>
        </Link>
      </div>

      {/* Upcoming Appointments Section */}
      <div className="grid gap-4">
        <div className="flex items-center space-x-2">
          <h2 className="text-xl font-semibold">Upcoming Consultations</h2>
          <Badge variant="secondary">{upcomingAppointments.length}</Badge>
        </div>

        <div className="grid gap-4">
          {upcomingAppointments.map((appointment) => (
            <Card key={appointment.id} className="border-l-4 border-l-blue-500">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">
                    {appointment.patientName}
                  </CardTitle>
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <Clock className="h-4 w-4" />
                    <span>
                      {appointment.time} • {appointment.date}
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Badge className="bg-blue-100 text-blue-800">
                        {appointment.status === "scheduled"
                          ? "Scheduled"
                          : "Ready"}
                      </Badge>
                      {appointment.hasAI && (
                        <Badge className="bg-green-100 text-green-800">
                          <Sparkles className="h-3 w-3 mr-1" />
                          AI Enhanced
                        </Badge>
                      )}
                    </div>
                    <Link
                      href={`/dashboard/appointments/consultation/${appointment.id}`}
                    >
                      <Button size="sm">
                        <Play className="h-4 w-4 mr-2" />
                        Start Consultation
                      </Button>
                    </Link>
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
      </div>

      <Separator />

      {/* Past Appointments Section */}
      <div className="grid gap-4">
        <div className="flex items-center space-x-2">
          <h2 className="text-xl font-semibold">Past Consultations</h2>
          <Badge variant="secondary">{pastAppointments.length}</Badge>
        </div>

        <div className="grid gap-4">
          {pastAppointments.map((appointment) => (
            <Card
              key={appointment.id}
              className="border-l-4 border-l-green-500"
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">
                    {appointment.patientName}
                  </CardTitle>
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <Clock className="h-4 w-4" />
                    <span>
                      {appointment.time} • {appointment.date}
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <Badge className="bg-green-100 text-green-800">
                      Completed
                    </Badge>
                    <span className="text-sm text-gray-500">
                      Duration: {appointment.duration}
                    </span>
                    {appointment.hasRecording && (
                      <div className="flex items-center space-x-1 text-sm text-gray-600">
                        <Volume2 className="h-3 w-3" />
                        <span>Recording</span>
                      </div>
                    )}
                    {appointment.hasReport && (
                      <div className="flex items-center space-x-1 text-sm text-gray-600">
                        <FileText className="h-3 w-3" />
                        <span>Report</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <Link
                      href={`/dashboard/appointments/consultation/${appointment.id}`}
                    >
                      <Button variant="outline" size="sm">
                        <FileText className="h-4 w-4 mr-2" />
                        View Report
                      </Button>
                    </Link>
                    <Link
                      href={`/dashboard/appointments/consultation/${appointment.id}`}
                    >
                      <Button size="sm">
                        <Play className="h-4 w-4 mr-2" />
                        Review Transcription
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ConsultationPage;
