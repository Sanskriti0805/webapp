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
        // Not signed in, redirect to doctor dashboard
        router.push('/doctor/dashboard')
        return
      }
      // Always redirect to doctor dashboard
      router.push('/doctor/dashboard')
    }
  }, [isLoaded, user, router])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-lg">Redirecting to your dashboard...</div>
    </div>
  )
} 