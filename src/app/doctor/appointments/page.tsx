"use client"

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar, 
  Clock, 
  Plus,
  MapPin,
  User,
  Phone,
  Mail,
  Settings
} from 'lucide-react'

// Sample doctor appointment data
const doctorAppointmentData = [
  {
    id: 1,
    patientName: "John Doe",
    patientEmail: "john.doe@email.com",
    patientPhone: "+1 234-567-8901",
    date: "2025-06-25",
    startTime: "09:00",
    endTime: "09:30",
    type: "consultation",
    reason: "Annual checkup",
    location: "Room 101",
    status: "confirmed"
  },
  {
    id: 2,
    patientName: "Jane Smith",
    patientEmail: "jane.smith@email.com",
    patientPhone: "+1 234-567-8902",
    date: "2025-06-26",
    startTime: "14:00",
    endTime: "14:30",
    type: "follow-up",
    reason: "Blood pressure follow-up",
    location: "Room 101",
    status: "confirmed"
  },
  {
    id: 3,
    patientName: "Lisa Davis",
    patientEmail: "lisa.d@email.com",
    patientPhone: "+1 234-567-8906",
    date: "2025-06-30",
    startTime: "15:00",
    endTime: "15:30",
    type: "consultation",
    reason: "Prescription renewal",
    location: "Room 101",
    status: "confirmed"
  }
]

const getAppointmentColor = (type: string) => {
  switch (type) {
    case 'consultation': return 'bg-emerald-100 border-emerald-300 text-emerald-800'
    case 'follow-up': return 'bg-blue-100 border-blue-300 text-blue-800'
    case 'specialist': return 'bg-purple-100 border-purple-300 text-purple-800'
    case 'emergency': return 'bg-red-100 border-red-300 text-red-800'
    default: return 'bg-gray-100 border-gray-300 text-gray-800'
  }
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'confirmed': return 'bg-green-100 text-green-800'
    case 'pending': return 'bg-yellow-100 text-yellow-800'
    case 'cancelled': return 'bg-red-100 text-red-800'
    case 'completed': return 'bg-blue-100 text-blue-800'
    default: return 'bg-gray-100 text-gray-800'
  }
}

export default function DoctorAppointments() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [view, setView] = useState<'week' | 'month' | 'day'>('day')

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      year: 'numeric' 
    })
  }

  const getAppointmentsForDate = (date: Date) => {
    // Format date in local timezone to avoid UTC conversion issues
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    const dateStr = `${year}-${month}-${day}`
    return doctorAppointmentData.filter(apt => apt.date === dateStr)
  }

  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate)
    if (view === 'day') {
      newDate.setDate(currentDate.getDate() + (direction === 'next' ? 1 : -1))
    } else if (view === 'week') {
      newDate.setDate(currentDate.getDate() + (direction === 'next' ? 7 : -7))
    } else {
      newDate.setMonth(currentDate.getMonth() + (direction === 'next' ? 1 : -1))
    }
    setCurrentDate(newDate)
  }

  const timeSlots = Array.from({ length: 11 }, (_, i) => {
    const hour = (i + 8).toString().padStart(2, '0')
    return `${hour}:00`
  })

  const getDayAppointments = () => {
    return getAppointmentsForDate(currentDate)
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Appointments</h1>
          <p className="text-gray-600">Manage your patient appointments</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline">
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </Button>
          <Button className="bg-emerald-600 hover:bg-emerald-700">
            <Plus className="mr-2 h-4 w-4" />
            New Appointment
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Today&apos;s Appointments</p>
                <p className="text-2xl font-bold text-gray-900">
                  {getAppointmentsForDate(new Date()).length}
                </p>
              </div>
              <Calendar className="h-8 w-8 text-emerald-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Confirmed</p>
                <p className="text-2xl font-bold text-green-600">
                  {doctorAppointmentData.filter(apt => apt.status === 'confirmed').length}
                </p>
              </div>
              <User className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {doctorAppointmentData.filter(apt => apt.status === 'pending').length}
                </p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Patients</p>
                <p className="text-2xl font-bold text-blue-600">
                  {doctorAppointmentData.length}
                </p>
              </div>
              <Calendar className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Calendar Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigateDate('prev')}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <h2 className="text-xl font-semibold min-w-[200px] text-center">
                  {view === 'day' 
                    ? currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
                    : formatDate(currentDate)
                  }
                </h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigateDate('next')}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentDate(new Date())}
              >
                Today
              </Button>
            </div>
            
            <div className="flex items-center space-x-2">
              <Button
                variant={view === 'day' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setView('day')}
              >
                Day
              </Button>
              <Button
                variant={view === 'week' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setView('week')}
              >
                Week
              </Button>
              <Button
                variant={view === 'month' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setView('month')}
              >
                Month
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="space-y-4">
            <div className="max-h-96 overflow-y-auto">
              <div className="space-y-1">
                {timeSlots.map((time) => {
                  const appointments = getDayAppointments().filter(apt => 
                    apt.startTime.startsWith(time.split(':')[0])
                  )
                  
                  return (
                    <div key={time} className="flex border-b border-gray-100">
                      <div className="w-20 py-4 text-sm text-gray-500 text-right pr-4">
                        {time}
                      </div>
                      <div className="flex-1 py-2 pl-4 border-l border-gray-200">
                        {appointments.map((appointment) => (
                          <div
                            key={appointment.id}
                            className={`p-3 rounded border border-l-4 cursor-pointer hover:shadow-sm mb-2 ${getAppointmentColor(appointment.type)}`}
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-medium">{appointment.patientName}</div>
                                <div className="text-sm opacity-75">{appointment.reason}</div>
                                <div className="flex items-center text-xs opacity-75 mt-1">
                                  <Clock className="mr-1 h-3 w-3" />
                                  {appointment.startTime} - {appointment.endTime}
                                </div>
                              </div>
                              <Badge className={getStatusColor(appointment.status)}>
                                {appointment.status}
                              </Badge>
                            </div>
                          </div>
                        ))}
                        {appointments.length === 0 && (
                          <div className="py-4 text-gray-400 text-sm">
                            No appointments scheduled
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Today's Appointments List */}
      <Card>
        <CardHeader>
          <CardTitle>Today&apos;s Appointments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {getAppointmentsForDate(new Date()).map((appointment) => (
              <div key={appointment.id} className="flex items-center space-x-4 p-4 border rounded-lg hover:bg-gray-50">
                <div className={`w-3 h-3 rounded-full ${getAppointmentColor(appointment.type).includes('emerald') ? 'bg-emerald-500' : getAppointmentColor(appointment.type).includes('blue') ? 'bg-blue-500' : getAppointmentColor(appointment.type).includes('purple') ? 'bg-purple-500' : 'bg-red-500'}`} />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-gray-900">{appointment.patientName}</h3>
                    <Badge className={getStatusColor(appointment.status)}>
                      {appointment.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{appointment.reason}</p>
                  <div className="flex items-center space-x-4 text-sm text-gray-600 mt-2">
                    <div className="flex items-center">
                      <Clock className="mr-1 h-4 w-4" />
                      {appointment.startTime} - {appointment.endTime}
                    </div>
                    <div className="flex items-center">
                      <MapPin className="mr-1 h-4 w-4" />
                      {appointment.location}
                    </div>
                    <div className="flex items-center">
                      <Phone className="mr-1 h-4 w-4" />
                      {appointment.patientPhone}
                    </div>
                    <div className="flex items-center">
                      <Mail className="mr-1 h-4 w-4" />
                      {appointment.patientEmail}
                    </div>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button variant="outline" size="sm">
                    View Details
                  </Button>
                  <Button variant="outline" size="sm">
                    Reschedule
                  </Button>
                </div>
              </div>
            ))}
            {getAppointmentsForDate(new Date()).length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No appointments scheduled for today
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
} 