"use client"

import { useEffect, useState } from 'react'
import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  Phone, 
  FileText,
  AlertCircle,
  CheckCircle,
  XCircle,
  CalendarDays,
  Plus,
  Filter,
  Search
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface Doctor {
  id: string
  name: string
  specialty: string
  location: string
  phone: string
  email: string
}

interface Appointment {
  id: string
  doctorId: string
  date: string
  startTime: string
  endTime: string
  status: string
  type: string
  reason: string
  paymentStatus: string
  paymentAmount: number
  doctor?: Doctor
}

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'confirmed':
    case 'scheduled':
      return 'bg-green-100 text-green-800 border-green-200'
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    case 'cancelled':
      return 'bg-red-100 text-red-800 border-red-200'
    case 'completed':
      return 'bg-blue-100 text-blue-800 border-blue-200'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

const getStatusIcon = (status: string) => {
  switch (status.toLowerCase()) {
    case 'confirmed':
    case 'scheduled':
      return <CheckCircle className="h-4 w-4" />
    case 'pending':
      return <AlertCircle className="h-4 w-4" />
    case 'cancelled':
      return <XCircle className="h-4 w-4" />
    case 'completed':
      return <CheckCircle className="h-4 w-4" />
    default:
      return <Calendar className="h-4 w-4" />
  }
}

const getPaymentStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'paid':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200'
    case 'pending':
      return 'bg-orange-100 text-orange-800 border-orange-200'
    case 'failed':
      return 'bg-red-100 text-red-800 border-red-200'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

export default function PatientAppointments() {
  const { user, isLoaded } = useUser()
  const router = useRouter()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    if (isLoaded && user) {
      const userRole = user.unsafeMetadata?.role as string
      if (userRole !== 'patient') {
        if (userRole === 'doctor') {
          router.replace('/doctor/dashboard')
        } else {
          router.replace('/select-role')
        }
        return
      }

      fetchAppointments()
    }
  }, [isLoaded, user, router])

  const fetchAppointments = async () => {
    try {
      setLoading(true)
      
      // Get patient ID first
      const patientResponse = await fetch('/api/auth/get-patient')
      if (!patientResponse.ok) {
        console.error('Failed to get patient data')
        return
      }
      
      const patientData = await patientResponse.json()
      const patientId = patientData.data?.id

      if (!patientId) {
        console.error('No patient ID found')
        return
      }

      // Fetch appointments
      const appointmentsResponse = await fetch(`/api/appointments?patientId=${patientId}`)
      if (appointmentsResponse.ok) {
        const appointmentsData = await appointmentsResponse.json()
        const appointmentsWithDoctors = await Promise.all(
          appointmentsData.data.map(async (appointment: Appointment) => {
            // Fetch doctor details for each appointment
            const doctorResponse = await fetch(`/api/doctors/${appointment.doctorId}`)
            if (doctorResponse.ok) {
              const doctorData = await doctorResponse.json()
              return {
                ...appointment,
                doctor: doctorData.data
              }
            }
            return appointment
          })
        )
        setAppointments(appointmentsWithDoctors)
      }
    } catch (error) {
      console.error('Error fetching appointments:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredAppointments = appointments.filter(appointment => {
    const matchesFilter = filter === 'all' || appointment.status.toLowerCase() === filter.toLowerCase()
    const matchesSearch = searchTerm === '' || 
      appointment.doctor?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.doctor?.specialty?.toLowerCase().includes(searchTerm.toLowerCase())
    
    return matchesFilter && matchesSearch
  })

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    })
  }

  const formatTime = (time: string) => {
    return time
  }

  const getUpcomingAppointments = () => {
    const now = new Date()
    return filteredAppointments.filter(apt => {
      const appointmentDate = new Date(apt.date)
      return appointmentDate >= now && apt.status.toLowerCase() !== 'cancelled'
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  }

  const getPastAppointments = () => {
    const now = new Date()
    return filteredAppointments.filter(apt => {
      const appointmentDate = new Date(apt.date)
      return appointmentDate < now || apt.status.toLowerCase() === 'cancelled'
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }

  if (!isLoaded || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600">Loading your appointments...</p>
        </div>
      </div>
    )
  }

  if (!user || user.unsafeMetadata?.role !== 'patient') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Redirecting...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Appointments</h1>
            <p className="text-gray-600">Manage and view all your medical appointments</p>
          </div>
          <Button 
            onClick={() => router.push('/patient/dashboard/schedule')}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Book New Appointment
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Appointments</p>
                  <p className="text-2xl font-bold text-gray-900">{appointments.length}</p>
                </div>
                <Calendar className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Upcoming</p>
                  <p className="text-2xl font-bold text-green-600">{getUpcomingAppointments().length}</p>
                </div>
                <CalendarDays className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Completed</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {appointments.filter(apt => apt.status.toLowerCase() === 'completed').length}
                  </p>
                </div>
                <CheckCircle className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Cancelled</p>
                  <p className="text-2xl font-bold text-red-600">
                    {appointments.filter(apt => apt.status.toLowerCase() === 'cancelled').length}
                  </p>
                </div>
                <XCircle className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search by doctor name, specialty, or reason..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Select value={filter} onValueChange={setFilter}>
                  <SelectTrigger className="w-48">
                    <Filter className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Appointments</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Appointments */}
        {getUpcomingAppointments().length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-gray-900">Upcoming Appointments</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {getUpcomingAppointments().map((appointment) => (
                <Card key={appointment.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="h-6 w-6 text-blue-600" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{appointment.doctor?.name || 'Unknown Doctor'}</CardTitle>
                          <CardDescription>{appointment.doctor?.specialty || 'General Medicine'}</CardDescription>
                        </div>
                      </div>
                      <Badge className={getStatusColor(appointment.status)}>
                        <div className="flex items-center space-x-1">
                          {getStatusIcon(appointment.status)}
                          <span>{appointment.status}</span>
                        </div>
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600">{formatDate(appointment.date)}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Clock className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600">
                          {formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600">{appointment.doctor?.location || 'Location TBD'}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <FileText className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600">{appointment.reason}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between pt-4 border-t">
                      <Badge className={getPaymentStatusColor(appointment.paymentStatus)}>
                        {appointment.paymentStatus}
                      </Badge>
                      <div className="text-right">
                        <p className="text-sm text-gray-600">Consultation Fee</p>
                        <p className="text-lg font-semibold text-gray-900">${appointment.paymentAmount}</p>
                      </div>
                    </div>

                    <div className="flex space-x-2 pt-4">
                      <Button variant="outline" size="sm" className="flex-1">
                        <Phone className="mr-2 h-4 w-4" />
                        Contact Doctor
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1">
                        <Calendar className="mr-2 h-4 w-4" />
                        Reschedule
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Past Appointments */}
        {getPastAppointments().length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-gray-900">Past Appointments</h2>
            <div className="space-y-4">
              {getPastAppointments().map((appointment) => (
                <Card key={appointment.id} className="opacity-75">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                          <User className="h-5 w-5 text-gray-600" />
                        </div>
                        <div>
                          <h3 className="font-medium">{appointment.doctor?.name || 'Unknown Doctor'}</h3>
                          <p className="text-sm text-gray-600">{appointment.doctor?.specialty || 'General Medicine'}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600">{formatDate(appointment.date)}</p>
                        <p className="text-sm text-gray-600">{formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}</p>
                      </div>
                      <Badge className={getStatusColor(appointment.status)}>
                        {appointment.status}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {filteredAppointments.length === 0 && (
          <Card>
            <CardContent className="p-12 text-center">
              <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No appointments found</h3>
              <p className="text-gray-600 mb-6">
                {searchTerm || filter !== 'all' 
                  ? 'Try adjusting your search or filter criteria.'
                  : 'You haven\'t booked any appointments yet.'
                }
              </p>
              <Button 
                onClick={() => router.push('/patient/dashboard/schedule')}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="mr-2 h-4 w-4" />
                Book Your First Appointment
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
} 