"use client"

import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, Stethoscope, ArrowRight } from 'lucide-react'
import { motion } from 'framer-motion'

export default function Home() {
  const { isLoaded, isSignedIn, user } = useUser()
  const router = useRouter()

  useEffect(() => {
    if (isLoaded && isSignedIn && user) {
      // Redirect based on user role
      const userRole = user.unsafeMetadata?.role as string
      if (userRole === 'doctor') {
        router.push('/doctor/dashboard')
      } else if (userRole === 'patient') {
        router.push('/patient/dashboard')
      } else {
        // If no role is set, redirect to role selection
        router.push('/select-role')
      }
    }
  }, [isLoaded, isSignedIn, user, router])

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  if (isSignedIn) {
    return null // Will be redirected by useEffect
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 dark:from-slate-950 dark:via-blue-950/30 dark:to-indigo-950/20">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-40">
        <div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent dark:via-white/[0.02] bg-[length:60px_60px] bg-repeat"
          style={{
            backgroundImage: `radial-gradient(circle at 30px 30px, rgba(156,146,172,0.03) 1px, transparent 1px)`,
          }}
        />
      </div>

      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-32 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-indigo-600/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -left-32 w-80 h-80 bg-gradient-to-br from-purple-400/20 to-pink-600/20 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-emerald-400/10 to-teal-600/10 rounded-full blur-3xl animate-pulse delay-500" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="w-full max-w-4xl space-y-8"
        >
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.7, ease: 'easeOut' }}
            className="text-center space-y-4"
          >
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 dark:text-white">
              Welcome to <span className="text-blue-600">HealthCare</span>
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Choose your portal to access personalized healthcare management
            </p>
          </motion.div>

          {/* Role Selection Cards */}
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Patient Portal */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.7, ease: 'easeOut' }}
            >
              <Card className="group hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-blue-200 transition-colors">
                    <Users className="h-8 w-8 text-blue-600" />
                  </div>
                  <CardTitle className="text-2xl font-bold text-gray-900">Patient Portal</CardTitle>
                  <CardDescription className="text-gray-600">
                    Access your medical records, appointments, and health information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• View medical history</li>
                    <li>• Schedule appointments</li>
                    <li>• Access lab results</li>
                    <li>• Manage prescriptions</li>
                  </ul>
                  <div className="space-y-2 pt-4">
                    <Link href="/patient/sign-up" className="block">
                      <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                        Sign Up as Patient
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                    <Link href="/patient/sign-in" className="block">
                      <Button variant="outline" className="w-full border-blue-200 text-blue-600 hover:bg-blue-50">
                        Sign In
                      </Button>
                    </Link>
                    <Link href="/patient/dashboard/schedule" className="block">
                      <Button variant="secondary" className="w-full border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 mt-2 font-semibold">
                        Book as Guest
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Doctor Portal */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.7, ease: 'easeOut' }}
            >
              <Card className="group hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-emerald-200 transition-colors">
                    <Stethoscope className="h-8 w-8 text-emerald-600" />
                  </div>
                  <CardTitle className="text-2xl font-bold text-gray-900">Doctor Portal</CardTitle>
                  <CardDescription className="text-gray-600">
                    Manage patients, appointments, and medical records
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• Patient management</li>
                    <li>• Appointment scheduling</li>
                    <li>• Medical record access</li>
                    <li>• Prescription management</li>
                  </ul>
                  <div className="space-y-2 pt-4">
                    <Link href="/doctor/sign-up" className="block">
                      <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
                        Sign Up as Doctor
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                    <Link href="/doctor/sign-in" className="block">
                      <Button variant="outline" className="w-full border-emerald-200 text-emerald-600 hover:bg-emerald-50">
                        Sign In
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
