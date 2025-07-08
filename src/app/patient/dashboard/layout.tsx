"use client"

import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { 
  Calendar, 
  FileText, 
  Pill, 
  Activity, 
  User, 
  Settings,
  Bell,
  Heart
} from 'lucide-react'
import Link from 'next/link'
import { UserButton } from '@clerk/nextjs'
import { BookingProvider } from './schedule/BookingContext'

export default function PatientDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, isLoaded } = useUser()
  const router = useRouter()

  useEffect(() => {
    if (isLoaded && user) {
      const userRole = user.unsafeMetadata?.role as string
      if (userRole && userRole !== 'patient') {
        if (userRole === 'doctor') {
          router.push('/doctor/dashboard')
        } else {
          router.push('/select-role')
        }
      }
    }
  }, [isLoaded, user, router])

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Patient Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Heart className="h-8 w-8 text-blue-600" />
                <span className="text-xl font-bold text-gray-900">HealthCare</span>
              </div>
              <div className="hidden md:flex items-center space-x-2 text-sm text-gray-600">
                <User className="h-4 w-4" />
                <span>Patient Portal</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm">
                <Bell className="h-4 w-4" />
              </Button>
              <UserButton 
                appearance={{
                  elements: {
                    avatarBox: "h-8 w-8"
                  }
                }}
              />
            </div>
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-4rem)]">
        {/* Patient Sidebar */}
        <nav className="w-64 bg-white shadow-sm border-r border-gray-200 overflow-y-auto">
          <div className="p-4">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Health Management
              </h3>
              <Link href="/patient/dashboard">
                <Button variant="ghost" className="w-full justify-start text-left">
                  <Activity className="mr-3 h-4 w-4 text-blue-600" />
                  Dashboard
                </Button>
              </Link>
              <Link href="/patient/dashboard/schedule">
                <Button variant="ghost" className="w-full justify-start text-left">
                  <Calendar className="mr-3 h-4 w-4 text-blue-600" />
                  Schedule Appointment
                </Button>
              </Link>
              <Link href="/patient/dashboard/appointments">
                <Button variant="ghost" className="w-full justify-start text-left">
                  <Calendar className="mr-3 h-4 w-4 text-green-600" />
                  My Appointments
                </Button>
              </Link>
              <Link href="/patient/records">
                <Button variant="ghost" className="w-full justify-start text-left">
                  <FileText className="mr-3 h-4 w-4 text-purple-600" />
                  Medical Records
                </Button>
              </Link>
              <Link href="/patient/prescriptions">
                <Button variant="ghost" className="w-full justify-start text-left">
                  <Pill className="mr-3 h-4 w-4 text-orange-600" />
                  Prescriptions
                </Button>
              </Link>
            </div>

            <div className="mt-8 space-y-2">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Account
              </h3>
              <Link href="/patient/profile">
                <Button variant="ghost" className="w-full justify-start text-left">
                  <User className="mr-3 h-4 w-4 text-gray-600" />
                  Profile
                </Button>
              </Link>
              <Link href="/patient/settings">
                <Button variant="ghost" className="w-full justify-start text-left">
                  <Settings className="mr-3 h-4 w-4 text-gray-600" />
                  Settings
                </Button>
              </Link>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <BookingProvider>
            {children}
          </BookingProvider>
        </main>
      </div>
    </div>
  )
} 