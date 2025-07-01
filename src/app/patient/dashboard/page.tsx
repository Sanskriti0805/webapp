"use client"

import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Calendar, FileText, Pill, Activity, Clock, User } from 'lucide-react'
import PatientRegistrationModal from '@/components/patient-registration-modal'

interface Patient {
  id: string
  name: string
  email: string
  phone: string
  dateOfBirth: Date
  gender: string
  address: {
    street: string
    city: string
    state: string
    zipCode: string
  }
  emergencyContact: {
    name: string
    phone: string
    relationship: string
  }
  medicalHistory: string[]
  allergies: string[]
  currentMedications: string[]
}

export default function PatientDashboard() {
  const { user, isLoaded } = useUser()
  const router = useRouter()
  const [patient, setPatient] = useState<Patient | null>(null)
  const [loading, setLoading] = useState(true)
  const [showRegistrationModal, setShowRegistrationModal] = useState(false)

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

      // Fetch patient data from MongoDB
      fetchPatientData()
    }
  }, [isLoaded, user, router])

  const fetchPatientData = async () => {
    try {
      const response = await fetch('/api/auth/get-patient', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const data = await response.json()
        setPatient(data.data)
      } else if (response.status === 404) {
        // Patient record doesn't exist, show registration modal
        setShowRegistrationModal(true)
      } else {
        console.error('Failed to fetch patient data')
      }
    } catch (error) {
      console.error('Error fetching patient data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRegistrationSuccess = () => {
    setShowRegistrationModal(false)
    // Refresh patient data
    fetchPatientData()
  }

  if (!isLoaded || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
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
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Patient Dashboard</h1>
          <p className="text-gray-600">Welcome back, {patient?.name || user.firstName || 'Patient'}!</p>
        </div>

        {patient ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Schedule Appointment
                </CardTitle>
                <CardDescription>
                  Book a new appointment with a doctor
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  onClick={() => router.push('/patient/dashboard/schedule')}
                  className="w-full"
                >
                  Book Now
                </Button>
              </CardContent>
            </Card>

            {/* Patient Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Patient Information
                </CardTitle>
                <CardDescription>
                  Your personal health information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p><strong>Name:</strong> {patient.name}</p>
                  <p><strong>Email:</strong> {patient.email}</p>
                  <p><strong>Phone:</strong> {patient.phone}</p>
                  <p><strong>Gender:</strong> {patient.gender}</p>
                </div>
              </CardContent>
            </Card>

            {/* Medical History */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Medical History
                </CardTitle>
                <CardDescription>
                  Your medical conditions and history
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {patient.medicalHistory && patient.medicalHistory.length > 0 ? (
                    <ul className="list-disc list-inside">
                      {patient.medicalHistory.map((condition, index) => (
                        <li key={index}>{condition}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-500">No medical history recorded</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Allergies */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Allergies
                </CardTitle>
                <CardDescription>
                  Known allergies and sensitivities
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {patient.allergies && patient.allergies.length > 0 ? (
                    <ul className="list-disc list-inside">
                      {patient.allergies.map((allergy, index) => (
                        <li key={index}>{allergy}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-500">No allergies recorded</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Current Medications */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Pill className="h-5 w-5" />
                  Current Medications
                </CardTitle>
                <CardDescription>
                  Medications you&apos;re currently taking
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {patient.currentMedications && patient.currentMedications.length > 0 ? (
                    <ul className="list-disc list-inside">
                      {patient.currentMedications.map((medication, index) => (
                        <li key={index}>{medication}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-500">No medications recorded</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Emergency Contact */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Emergency Contact
                </CardTitle>
                <CardDescription>
                  Your emergency contact information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p><strong>Name:</strong> {patient.emergencyContact.name}</p>
                  <p><strong>Phone:</strong> {patient.emergencyContact.phone}</p>
                  <p><strong>Relationship:</strong> {patient.emergencyContact.relationship}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="text-center py-12">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Complete Your Patient Profile
            </h2>
            <p className="text-gray-600 mb-6">
              Please provide your information to complete your patient profile and access all features.
            </p>
            <Button onClick={() => setShowRegistrationModal(true)}>
              Complete Profile
            </Button>
          </div>
        )}
      </div>

      {/* Patient Registration Modal */}
      <PatientRegistrationModal
        isOpen={showRegistrationModal}
        onClose={() => setShowRegistrationModal(false)}
        onSuccess={handleRegistrationSuccess}
      />
    </div>
  )
} 