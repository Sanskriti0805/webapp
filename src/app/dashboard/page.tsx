"use client"

import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function Dashboard() {
  const { user, isLoaded } = useUser()
  const router = useRouter()

  useEffect(() => {
    if (isLoaded) {
      if (!user) {
        // Not signed in, redirect to select role
        router.push('/select-role')
        return
      }

      const userRole = user.unsafeMetadata?.role as string
      
      if (userRole === 'doctor') {
        router.push('/doctor/dashboard')
      } else if (userRole === 'patient') {
        router.push('/patient/dashboard')
      } else {
        // No role assigned, go to role selection
        router.push('/select-role')
      }
    }
  }, [isLoaded, user, router])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-lg">Redirecting to your dashboard...</div>
    </div>
  )
} 