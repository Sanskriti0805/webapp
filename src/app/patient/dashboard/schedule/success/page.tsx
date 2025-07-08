"use client"

import { useEffect, useState, useRef, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  CheckCircle, 
  Calendar, 
  Clock, 
  CreditCard,
  ArrowRight,
  Stethoscope
} from 'lucide-react'
import { formatDisplayDate, formatDisplayTime } from '@/lib/utils/timeSlots'

interface AppointmentDetails {
  id?: string
  doctorId?: string
  doctorName?: string
  date?: string
  time?: string
  amount?: number
  sessionId?: string
  guestName?: string
  guestEmail?: string
  guestPhone?: string
}

export default function AppointmentSuccess() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get('session_id')
  
  const [appointmentDetails, setAppointmentDetails] = useState<AppointmentDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const hasRunForSession = useRef<string | null>(null)

  const verifyPaymentAndCreateAppointment = useCallback(async () => {
    if (processing) return // Prevent multiple simultaneous requests
    
    try {
      setProcessing(true)
      
      // First, verify the payment with Stripe
      const verifyResponse = await fetch(`/api/create-checkout-session?session_id=${sessionId}`)
      
      if (!verifyResponse.ok) {
        throw new Error('Failed to verify payment')
      }

      const verifyData = await verifyResponse.json()
      
      if (!verifyData.success) {
        throw new Error('Payment verification failed')
      }

      const { appointmentDetails: details } = verifyData

      // If guest info is present in details, use it
      let guestInfo = null
      if (!(details.guestName && details.guestEmail && details.guestPhone)) {
        // Try to get guest info from sessionStorage
        const stored = sessionStorage.getItem('guestInfo')
        if (stored) {
          guestInfo = JSON.parse(stored)
          // Clear after use
          sessionStorage.removeItem('guestInfo')
        }
      }
      const isGuest = !!(details.guestName && details.guestEmail && details.guestPhone) || !!guestInfo
      let patientId = undefined
      if (!isGuest) {
        // Get patient ID from user data
        const patientResponse = await fetch('/api/auth/get-patient')
        if (patientResponse.ok) {
          const patientData = await patientResponse.json()
          patientId = patientData.data?.id || undefined
        }
      }

      // Check if appointment already exists for this session to prevent duplicates
      let existingAppointment = null
      if (!isGuest && patientId) {
        const existingAppointmentResponse = await fetch(`/api/appointments?patientId=${patientId}`)
        if (existingAppointmentResponse.ok) {
          const existingData = await existingAppointmentResponse.json()
          existingAppointment = existingData.data?.find((apt: { stripeSessionId?: string }) => 
            apt.stripeSessionId === sessionId
          )
        }
      }

      // For guests, skip patient check
      if (existingAppointment) {
        const doctorResponse = await fetch(`/api/doctors/${details.doctorId}`)
        const doctorData = await doctorResponse.json()
        setAppointmentDetails({
          id: existingAppointment.id,
          doctorId: details.doctorId,
          doctorName: doctorData.success ? doctorData.data.name : 'Unknown Doctor',
          date: details.date,
          time: details.time,
          amount: details.amount,
          sessionId: sessionId || undefined,
          guestName: existingAppointment.guestName,
          guestEmail: existingAppointment.guestEmail,
          guestPhone: existingAppointment.guestPhone,
        })
        setLoading(false)
        return
      }

      // Create the appointment in our database
      const appointmentResponse = await fetch('/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          patientId: isGuest ? undefined : patientId,
          doctorId: details.doctorId,
          date: details.date,
          startTime: details.time,
          endTime: calculateEndTime(details.time),
          reason: 'General consultation',
          paymentAmount: details.amount,
          stripeSessionId: sessionId || undefined,
          guestName: isGuest ? (details.guestName || guestInfo?.guestName) : undefined,
          guestEmail: isGuest ? (details.guestEmail || guestInfo?.guestEmail) : undefined,
          guestPhone: isGuest ? (details.guestPhone || guestInfo?.guestPhone) : undefined,
        }),
      })

      if (!appointmentResponse.ok) {
        const errorData = await appointmentResponse.json()
        throw new Error(errorData.error || 'Failed to create appointment')
      }

      const appointmentData = await appointmentResponse.json()
      
      // Get doctor details
      const doctorResponse = await fetch(`/api/doctors/${details.doctorId}`)
      const doctorData = await doctorResponse.json()

      setAppointmentDetails({
        id: appointmentData.data.id,
        doctorId: details.doctorId,
        doctorName: doctorData.success ? doctorData.data.name : 'Unknown Doctor',
        date: details.date,
        time: details.time,
        amount: details.amount,
        sessionId: sessionId || undefined,
        guestName: appointmentData.data.guestName,
        guestEmail: appointmentData.data.guestEmail,
        guestPhone: appointmentData.data.guestPhone,
      })

    } catch (error) {
      console.error('Error processing appointment:', error)
      setError(error instanceof Error ? error.message : 'An error occurred')
    } finally {
      setLoading(false)
      setProcessing(false)
    }
  }, [sessionId, processing])

  useEffect(() => {
    if (sessionId) {
      if (hasRunForSession.current === sessionId) {
        console.warn('verifyPaymentAndCreateAppointment called more than once for session:', sessionId)
        return
      }
      hasRunForSession.current = sessionId
      verifyPaymentAndCreateAppointment()
    } else {
      setError('No payment session found')
      setLoading(false)
    }
  }, [sessionId, verifyPaymentAndCreateAppointment])

  const calculateEndTime = (startTime: string): string => {
    const [hours, minutes] = startTime.split(':').map(Number)
    const startMinutes = hours * 60 + minutes
    const endMinutes = startMinutes + 30 // 30-minute appointment
    const endHours = Math.floor(endMinutes / 60)
    const endMins = endMinutes % 60
    return `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600">Processing your appointment...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-red-200">
          <CardContent className="p-6 text-center space-y-4">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
              <div className="text-red-600 text-2xl">✕</div>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Something went wrong</h2>
              <p className="text-gray-600">{error}</p>
            </div>
            <Button 
              onClick={() => window.location.href = '/patient/dashboard/schedule'}
              className="w-full"
            >
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-8">
        {/* Success Header */}
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="h-12 w-12 text-green-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Appointment Confirmed!</h1>
            <p className="text-gray-600 text-lg">Your appointment has been successfully scheduled and paid for.</p>
          </div>
        </div>

        {/* Appointment Details Card */}
        <Card className="shadow-lg">
          <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
            <CardTitle className="text-xl flex items-center">
              <Calendar className="h-6 w-6 mr-3" />
              Appointment Details
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            {/* Doctor Information */}
            <div className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center">
                <Stethoscope className="h-8 w-8 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">{appointmentDetails?.doctorName}</h3>
                <p className="text-blue-600">Medical Consultation</p>
                <p className="text-gray-600 text-sm">Professional Healthcare Provider</p>
              </div>
            </div>

            {/* Guest Info (if present) */}
            {appointmentDetails?.guestName && (
              <div className="p-4 bg-yellow-50 rounded-lg">
                <div className="font-semibold text-gray-900">Guest Information</div>
                <div className="text-gray-700">Name: {appointmentDetails.guestName}</div>
                <div className="text-gray-700">Email: {appointmentDetails.guestEmail}</div>
                <div className="text-gray-700">Phone: {appointmentDetails.guestPhone}</div>
              </div>
            )}

            {/* Date and Time */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <Calendar className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <div className="font-semibold text-gray-900">
                    {appointmentDetails?.date && formatDisplayDate(appointmentDetails.date)}
                  </div>
                  <div className="text-sm text-gray-600">Appointment Date</div>
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                  <Clock className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <div className="font-semibold text-gray-900">
                    {appointmentDetails?.time && formatDisplayTime(appointmentDetails.time)}
                  </div>
                  <div className="text-sm text-gray-600">Time</div>
                </div>
              </div>
            </div>

            {/* Payment Information */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <CreditCard className="h-5 w-5 text-gray-600" />
                  <span className="text-gray-700">Payment Status</span>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-green-600">Paid</div>
                  <div className="text-lg font-bold text-gray-900">
                    ${appointmentDetails?.amount}
                  </div>
                </div>
              </div>
            </div>

            {/* Appointment ID */}
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-gray-900">Appointment ID</div>
                  <div className="text-sm text-gray-600">Keep this for your records</div>
                </div>
                <div className="font-mono text-blue-600 font-semibold">
                  {appointmentDetails?.id}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button 
            size="lg"
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => window.location.href = '/patient/dashboard/appointments'}
          >
            <Calendar className="h-5 w-5 mr-2" />
            View My Appointments
          </Button>
          
          <Button 
            variant="outline" 
            size="lg"
            onClick={() => window.location.href = '/patient/dashboard/schedule'}
          >
            Schedule Another
            <ArrowRight className="h-5 w-5 ml-2" />
          </Button>
        </div>

        {/* Next Steps */}
        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 mb-4">What happens next?</h3>
            <ul className="space-y-3 text-sm text-gray-600">
              <li className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-blue-600 font-semibold text-xs">1</span>
                </div>
                                 <span>You&apos;ll receive a confirmation email with appointment details</span>
               </li>
               <li className="flex items-start space-x-3">
                 <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                   <span className="text-blue-600 font-semibold text-xs">2</span>
                 </div>
                 <span>We&apos;ll send you a reminder 24 hours before your appointment</span>
              </li>
              <li className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-blue-600 font-semibold text-xs">3</span>
                </div>
                <span>Please arrive 15 minutes early for check-in</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
} 