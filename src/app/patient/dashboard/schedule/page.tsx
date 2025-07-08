"use client"

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Calendar, 
  Clock, 
  Star,
  MapPin,
  GraduationCap,
  Languages,
  ArrowLeft,
  CreditCard,
  Stethoscope
} from 'lucide-react'
import { Doctor, DaySchedule } from '@/lib/db/schema'
import { formatDisplayDate, formatDisplayTime } from '@/lib/utils/timeSlots'
import { Input } from '@/components/ui/input'
import { useUser } from '@clerk/nextjs'
import { useBookingContext } from './BookingContext'

interface ScheduleStep {
  step: number
  title: string
  description: string
}

const scheduleSteps: ScheduleStep[] = [
  { step: 1, title: 'Select Doctor', description: 'Choose your healthcare provider' },
  { step: 2, title: 'Pick Time', description: 'Select your preferred appointment time' },
  { step: 3, title: 'Confirm & Pay', description: 'Review details and complete payment' }
]

export default function ScheduleAppointment() {
  const [currentStep, setCurrentStep] = useState(1)
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null)
  const [availability, setAvailability] = useState<DaySchedule[]>([])
  const [selectedDate, setSelectedDate] = useState<string>("")
  const [selectedTime, setSelectedTime] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isGuest, setIsGuest] = useState(false)
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const { isSignedIn } = useUser()
  const { state: bookingState, dispatch } = useBookingContext()

  console.log('availability', availability)

  // Fetch doctors on component mount
  useEffect(() => {
    fetchDoctors()
  }, [])

  // Set guest mode automatically for unauthenticated users
  useEffect(() => {
    if (!isSignedIn) {
      setIsGuest(true)
    }
  }, [isSignedIn])

  const fetchDoctors = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/doctors')
      const data = await response.json()
      
      if (data.success) {
        setDoctors(data.data)
      } else {
        setError('Failed to load doctors')
      }
         } catch {
       setError('Failed to load doctors')
     } finally {
      setLoading(false)
    }
  }

  const fetchDoctorAvailability = async (doctorId: string) => {
    setLoading(true)
    try {
      const response = await fetch(`/api/doctors/${doctorId}/availability`)
      const data = await response.json()
      
      if (data.success) {
        setAvailability(data.data.availability)
      } else {
        setError('Failed to load availability')
      }
         } catch {
       setError('Failed to load availability')
     } finally {
      setLoading(false)
    }
  }

  const handleDoctorSelect = async (doctor: Doctor) => {
    setSelectedDoctor(doctor)
    setSelectedDate("")
    setSelectedTime("")
    setCurrentStep(2)
    await fetchDoctorAvailability(doctor.id)
  }

  const handleTimeSlotSelect = async (date: string, time: string) => {
    // Refresh availability to ensure slot is still available
    if (selectedDoctor) {
      setLoading(true)
      await fetchDoctorAvailability(selectedDoctor.id)
      setLoading(false)
      
      // Find the specific slot to check if it's still available
      const dayAvailability = availability.find(day => day.date === date)
      const slot = dayAvailability?.slots.find(s => s.time === time)
      
      if (!slot?.isAvailable) {
        setError('This time slot is no longer available. Please select another time.')
        return
      }
    }
    
    setSelectedDate(date)
    setSelectedTime(time)
    setCurrentStep(3)
    setError(null)
  }

  const handlePayment = async () => {
    if (!selectedDoctor || !selectedDate || !selectedTime) return

    if (isGuest && (!guestName || !guestEmail || !guestPhone)) {
      setError('Please fill in all guest information fields.')
      return
    }

    // Save guest info to sessionStorage before redirecting to payment
    if (isGuest) {
      sessionStorage.setItem('guestInfo', JSON.stringify({
        guestName,
        guestEmail,
        guestPhone
      }))
    }

    setLoading(true)
    try {
      await fetchDoctorAvailability(selectedDoctor.id)
      const dayAvailability = availability.find(day => day.date === selectedDate)
      const slot = dayAvailability?.slots.find(s => s.time === selectedTime)
      if (!slot?.isAvailable) {
        setError('This time slot is no longer available. Please select another time.')
        setCurrentStep(2)
        setLoading(false)
        return
      }
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: selectedDoctor.consultationFee * 100,
          doctorId: selectedDoctor.id,
          doctorName: selectedDoctor.name,
          date: selectedDate,
          time: selectedTime,
          patientEmail: isGuest ? guestEmail : 'patient@example.com',
          guestName: isGuest ? bookingState.guestName : undefined,
          guestEmail: isGuest ? bookingState.guestEmail : undefined,
          guestPhone: isGuest ? bookingState.guestPhone : undefined,
          isGuest,
        }),
      })
      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`)
      }
      const data = await response.json()
      if (data.error) {
        throw new Error(data.error)
      }
      if (data.url) {
        window.location.href = data.url
      } else {
        throw new Error('No checkout URL received')
      }
    } catch (error) {
      console.error('Payment error:', error)
      setError(`Payment failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      setLoading(false)
    }
  }

  const renderStepIndicator = () => (
    <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
      <div className="flex items-center justify-between">
        {scheduleSteps.map((step, index) => (
          <div key={step.step} className="flex items-center flex-1">
            <div className={`flex items-center ${index < scheduleSteps.length - 1 ? 'flex-1' : ''}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all ${
                step.step < currentStep 
                  ? 'bg-green-600 text-white' 
                  : step.step === currentStep
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}>
                {step.step < currentStep ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                ) : (
                  step.step
                )}
              </div>
              <div className="ml-3">
                <div className={`text-sm font-medium transition-colors ${
                  step.step <= currentStep ? 'text-blue-600' : 'text-gray-500'
                }`}>
                  {step.title}
                </div>
                <div className="text-xs text-gray-500">{step.description}</div>
              </div>
            </div>
            {index < scheduleSteps.length - 1 && (
              <div className={`flex-1 h-1 mx-4 rounded transition-colors ${
                step.step < currentStep ? 'bg-green-600' : 'bg-gray-200'
              }`} />
            )}
          </div>
        ))}
      </div>
    </div>
  )

  const renderDoctorSelection = () => (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
          <CardTitle className="text-2xl text-gray-900">Choose Your Doctor</CardTitle>
          <p className="text-gray-600 mt-2">Select from our qualified healthcare professionals</p>
        </CardHeader>
      </Card>
      
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <p className="text-red-600">{error}</p>
          </CardContent>
        </Card>
      )}
      
      {loading ? (
        <Card>
          <CardContent className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {doctors.map((doctor) => (
            <Card 
              key={doctor.id} 
              className="cursor-pointer hover:shadow-md transition-all duration-200 border hover:border-blue-300 group"
              onClick={() => handleDoctorSelect(doctor)}
            >
              <CardContent className="p-6">
                <div className="flex items-start space-x-6">
                  <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center group-hover:from-blue-200 group-hover:to-blue-300 transition-all">
                    <Stethoscope className="h-10 w-10 text-blue-600" />
                  </div>
                  
                  <div className="flex-1 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">{doctor.name}</h3>
                        <p className="text-blue-600 font-medium">{doctor.specialty}</p>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center space-x-1">
                          <Star className="h-4 w-4 text-yellow-400 fill-current" />
                          <span className="text-sm font-medium text-gray-700">{doctor.rating}</span>
                        </div>
                        <p className="text-lg font-bold text-gray-900">${doctor.consultationFee}</p>
                      </div>
                    </div>
                    
                    <p className="text-gray-600 text-sm line-clamp-2">{doctor.bio}</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div className="flex items-center space-x-2">
                        <GraduationCap className="h-4 w-4 text-gray-500" />
                        <span className="text-gray-700">{doctor.experience} years exp.</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-gray-500" />
                        <span className="text-gray-700">{doctor.location}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Languages className="h-4 w-4 text-gray-500" />
                        <span className="text-gray-700">{doctor.languages.join(', ')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )

  const renderTimeSlotSelection = () => (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl text-gray-900">Select Appointment Time</CardTitle>
              <p className="text-gray-600 mt-2">Choose your preferred date and time with {selectedDoctor?.name}</p>
            </div>
            <Button 
              variant="outline" 
              onClick={() => setCurrentStep(1)}
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Doctors</span>
            </Button>
          </div>
        </CardHeader>
      </Card>

      {selectedDoctor && (
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-4 mb-6">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center">
                <Stethoscope className="h-8 w-8 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{selectedDoctor.name}</h3>
                <p className="text-blue-600">{selectedDoctor.specialty}</p>
                <p className="text-sm text-gray-600">{selectedDoctor.location}</p>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div className="space-y-6">
                {availability.map((daySchedule, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900 mb-3">
                      {formatDisplayDate(daySchedule.date)}
                    </h4>
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                      {daySchedule.slots.map((slot) => (
                        <Button
                          key={`${daySchedule.date}-${slot.time}`}
                          variant={
                            selectedDate === daySchedule.date && selectedTime === slot.time 
                              ? "default" 
                              : slot.isAvailable 
                              ? "outline" 
                              : "secondary"
                          }
                          disabled={!slot.isAvailable}
                          size="sm"
                          className={`text-xs transition-all ${
                            !slot.isAvailable 
                              ? 'opacity-40 cursor-not-allowed bg-gray-100 text-gray-400 border-gray-200 hover:bg-gray-100 hover:text-gray-400' 
                              : selectedDate === daySchedule.date && selectedTime === slot.time
                              ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700'
                              : 'hover:bg-blue-50 hover:border-blue-500 hover:text-blue-700'
                          }`}
                          onClick={() => slot.isAvailable && handleTimeSlotSelect(daySchedule.date, slot.time)}
                        >
                          {formatDisplayTime(slot.time)}
                          {!slot.isAvailable && (
                            <span className="ml-1 text-xs">✕</span>
                          )}
                        </Button>
                      ))}
                    </div>
                    {daySchedule.slots.filter(slot => slot.isAvailable).length === 0 && (
                      <p className="text-gray-500 text-center py-4 text-sm">No available slots for this day</p>
                    )}
                  </div>
                ))}
                
                {availability.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No available appointments in the next 2 weeks</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )

  const renderPaymentConfirmation = () => (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="outline" size="sm" onClick={() => setCurrentStep(2)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Time Selection
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Confirm & Pay</h2>
          <p className="text-gray-600">Review your appointment details and complete payment</p>
        </div>
      </div>
      {/* Only show guest toggle for authenticated users */}
      {isSignedIn ? (
        <div className="flex items-center mb-4">
          <input
            type="checkbox"
            id="guest-toggle"
            checked={isGuest}
            onChange={e => setIsGuest(e.target.checked)}
            className="mr-2"
          />
          <label htmlFor="guest-toggle" className="text-gray-700">Book as Guest (no account required)</label>
        </div>
      ) : null}
      {isGuest && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Guest Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Full Name"
              value={guestName}
              onChange={e => {
                setGuestName(e.target.value)
                dispatch({ type: 'SET_GUEST_INFO', payload: { guestName: e.target.value, guestEmail, guestPhone } })
              }}
              className="w-full"
            />
            <Input
              placeholder="Email Address"
              value={guestEmail}
              onChange={e => {
                setGuestEmail(e.target.value)
                dispatch({ type: 'SET_GUEST_INFO', payload: { guestName, guestEmail: e.target.value, guestPhone } })
              }}
              className="w-full"
              type="email"
            />
            <Input
              placeholder="Phone Number"
              value={guestPhone}
              onChange={e => {
                setGuestPhone(e.target.value)
                dispatch({ type: 'SET_GUEST_INFO', payload: { guestName, guestEmail, guestPhone: e.target.value } })
              }}
              className="w-full"
              type="tel"
            />
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Appointment Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center">
              <Stethoscope className="h-8 w-8 text-blue-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">{selectedDoctor?.name}</h3>
              <p className="text-blue-600">{selectedDoctor?.specialty}</p>
              <p className="text-gray-600 text-sm">{selectedDoctor?.location}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center space-x-3">
              <Calendar className="h-6 w-6 text-blue-600" />
              <div>
                <div className="font-semibold text-gray-900">
                  {formatDisplayDate(selectedDate)}
                </div>
                <div className="text-sm text-gray-600">Appointment Date</div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <Clock className="h-6 w-6 text-blue-600" />
              <div>
                <div className="font-semibold text-gray-900">
                  {formatDisplayTime(selectedTime)}
                </div>
                <div className="text-sm text-gray-600">Time</div>
              </div>
            </div>
          </div>
          <div className="border-t pt-4">
            <div className="flex justify-between items-center text-lg">
              <span className="font-semibold text-gray-900">Total Amount</span>
              <span className="text-2xl font-bold text-green-600">
                ${selectedDoctor?.consultationFee}
              </span>
            </div>
          </div>
          <Button 
            className="w-full bg-blue-600 hover:bg-blue-700" 
            size="lg"
            onClick={handlePayment}
            disabled={loading}
          >
            <CreditCard className="h-5 w-5 mr-2" />
            {loading ? 'Processing...' : `Pay $${selectedDoctor?.consultationFee}`}
          </Button>
        </CardContent>
      </Card>
    </div>
  )

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Schedule Appointment</h1>
        <p className="text-gray-600">Book your appointment with our healthcare professionals</p>
      </div>

      {renderStepIndicator()}
      
      {currentStep === 1 && renderDoctorSelection()}
      {currentStep === 2 && renderTimeSlotSelection()}
      {currentStep === 3 && renderPaymentConfirmation()}
    </div>
  )
} 