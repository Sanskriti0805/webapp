"use client";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useUser } from '@clerk/nextjs';
import { Calendar, Clock, DollarSign, Mail, MapPin, Phone, Star, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

interface Doctor {
  id: string
  name: string
  email: string
  phone: string
  specialty: string
  experience: number
  rating: number
  consultationFee: number
  location: string
  bio: string
  education: string[]
  languages: string[]
  availability: {
    dayOfWeek: number
    startTime: string
    endTime: string
    slotDuration: number
    breakTimes?: {
      startTime: string
      endTime: string
    }[]
  }[]
}

export default function DoctorDashboard() {
  const { user, isLoaded } = useUser()
  const router = useRouter()
  const [doctor, setDoctor] = useState<Doctor | null>(null)
  const [loading, setLoading] = useState(true)
  const isFetchDoctorDataCalled = useRef(false);

  useEffect(() => {
    if (isLoaded && user && !isFetchDoctorDataCalled.current) {
      isFetchDoctorDataCalled.current=true;
      // Fetch doctor data from MongoDB
      fetchDoctorData()
    }
  }, [isLoaded, user, router])

  // Remove the auto-opening modal logic
  // useEffect(() => {
  //   if (!loading && doctor) {
  //     // Show modal if doctor details are default/incomplete
  //     if (
  //       !doctor.name ||
  //       !doctor.specialty
  //     ) {
  //       setShowProfileModal(true);
  //     }
  //   }
  // }, [loading, doctor]);

  const fetchDoctorData = async () => {
    try {
      const response = await fetch('/api/auth/get-doctor', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const data = await response.json()
        setDoctor(data.data)
      } else if (response.status === 404) {
        console.log('Doctor record doesn\'t exist, creating one')
        // Doctor record doesn't exist, create one
        const createResponse = await fetch('/api/auth/create-doctor', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (createResponse.ok) {
          const createData = await createResponse.json()
          setDoctor(createData.data)
        } else if (createResponse.status === 409) {
          // Doctor already exists, fetch again
          const retry = await fetch('/api/auth/get-doctor', {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          })
          if (retry.ok) {
            const retryData = await retry.json()
            setDoctor(retryData.data)
          } else {
            console.error('Failed to fetch doctor after 409')
          }
        } else {
          console.error('Failed to create doctor record')
        }
      } else {
        console.error('Failed to fetch doctor data')
      }
    } catch (error) {
      console.error('Error fetching doctor data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!isLoaded || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  // if (!user || user.unsafeMetadata?.role !== 'doctor') {
  //   return (
  //     <div className="min-h-screen flex items-center justify-center">
  //       <div className="text-lg">Redirecting...</div>
  //     </div>
  //   )
  // }

  return (
    <div className="space-y-6">
      {/* DoctorRegistrationModal removed from here; will be handled globally */}
      {/* Welcome Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Doctor Dashboard</h1>
          <p className="text-gray-600">Welcome back, {doctor?.name || user?.firstName || 'Doctor'}!</p>
        </div>
        {/* Removed Edit Profile button */}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Doctor Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Doctor Profile
            </CardTitle>
            <CardDescription>
              Your professional information
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-gray-500">Name</p>
                <p className="text-gray-900">{doctor?.name || 'Not set'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Specialty</p>
                <p className="text-gray-900">{doctor?.specialty || 'Not set'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Experience</p>
                <p className="text-gray-900">{doctor?.experience || 0} years</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Rating</p>
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 text-yellow-400 fill-current" />
                  <span className="text-gray-900">{doctor?.rating || 0}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5" />
              Contact Information
            </CardTitle>
            <CardDescription>
              Your contact details
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-gray-500" />
                <span className="text-gray-900">{doctor?.email || 'Not set'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-gray-500" />
                <span className="text-gray-900">{doctor?.phone || 'Not set'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-gray-500" />
                <span className="text-gray-900">{doctor?.location || 'Not set'}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Financial Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Financial Overview
            </CardTitle>
            <CardDescription>
              Your consultation fees and earnings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-gray-500">Consultation Fee</p>
                <p className="text-2xl font-bold text-green-600">${doctor?.consultationFee || 0}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Languages</p>
                <p className="text-gray-900">{doctor?.languages?.join(', ') || 'English'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Availability */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Availability
            </CardTitle>
            <CardDescription>
              Your working hours
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {doctor?.availability && doctor.availability.length > 0 ? (
                <div className="space-y-1">
                  {doctor.availability.map((avail, index) => {
                    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
                    return (
                      <div key={index} className="text-sm">
                        <span className="font-medium">{days[avail.dayOfWeek]}:</span>
                        <span className="text-gray-600 ml-2">
                          {avail.startTime} - {avail.endTime}
                        </span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-gray-500">No availability set</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Quick Actions
            </CardTitle>
            <CardDescription>
              Manage your practice
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <Button 
                onClick={() => router.push('/doctor/dashboard/appointments')}
                className="w-full"
              >
                View Appointments
              </Button>
              <Button 
                variant="outline"
                onClick={() => router.push('/doctor/dashboard/patients')}
                className="w-full"
              >
                Manage Patients
              </Button>
              <Button 
                variant="outline"
                onClick={() => router.push('/doctor/dashboard/records')}
                className="w-full"
              >
                Medical Records
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Education & Bio */}
        <Card>
          <CardHeader>
            <CardTitle>Education & Bio</CardTitle>
            <CardDescription>
              Your qualifications and background
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-gray-500">Bio</p>
                <p className="text-gray-900 text-sm">{doctor?.bio || 'No bio available'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Education</p>
                <ul className="text-sm text-gray-900 space-y-1">
                  {doctor?.education && doctor.education.length > 0 ? (
                    doctor.education.map((edu, index) => (
                      <li key={index}>• {edu}</li>
                    ))
                  ) : (
                    <li>• Medical Degree</li>
                  )}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
