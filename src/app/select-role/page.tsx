"use client"

import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, Stethoscope, ArrowRight } from 'lucide-react'

export default function SelectRole() {
  const { user, isLoaded } = useUser()
  const router = useRouter()
  const [isUpdating, setIsUpdating] = useState(false)

  // Redirect users who already have a role assigned
  useEffect(() => {
    if (isLoaded && user) {
      const userRole = user.unsafeMetadata?.role as string
      if (userRole === 'doctor') {
        router.push('/doctor/dashboard')
      } else if (userRole === 'patient') {
        router.push('/patient/dashboard')
      }
    }
  }, [isLoaded, user, router])

  // Show loading state while checking user role
  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  const selectRole = async (role: 'patient' | 'doctor') => {
    if (!user) return
    
    setIsUpdating(true)
    try {
      await user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          role: role
        }
      })
      
      // Redirect to appropriate dashboard
      if (role === 'doctor') {
        router.push('/doctor/dashboard')
      } else {
        router.push('/patient/dashboard')
      }
    } catch (error) {
      console.error('Error updating user role:', error)
      setIsUpdating(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 dark:from-slate-950 dark:via-blue-950/30 dark:to-indigo-950/20">
      <div className="absolute inset-0 opacity-40">
        <div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent dark:via-white/[0.02] bg-[length:60px_60px] bg-repeat"
          style={{
            backgroundImage: `radial-gradient(circle at 30px 30px, rgba(156,146,172,0.03) 1px, transparent 1px)`,
          }}
        />
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-4xl space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white">
              Almost There!
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Please select your role to access the appropriate dashboard
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            <Card className="group hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 border-0 shadow-lg bg-white/80 backdrop-blur-sm">
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-blue-200 transition-colors">
                  <Users className="h-8 w-8 text-blue-600" />
                </div>
                <CardTitle className="text-2xl font-bold text-gray-900">I am a Patient</CardTitle>
                <CardDescription className="text-gray-600">
                  Access your medical records, appointments, and health information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  onClick={() => selectRole('patient')}
                  disabled={isUpdating}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isUpdating ? 'Setting up...' : 'Continue as Patient'}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 border-0 shadow-lg bg-white/80 backdrop-blur-sm">
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-emerald-200 transition-colors">
                  <Stethoscope className="h-8 w-8 text-emerald-600" />
                </div>
                <CardTitle className="text-2xl font-bold text-gray-900">I am a Doctor</CardTitle>
                <CardDescription className="text-gray-600">
                  Manage patients, appointments, and medical records
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  onClick={() => selectRole('doctor')}
                  disabled={isUpdating}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {isUpdating ? 'Setting up...' : 'Continue as Doctor'}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
} 