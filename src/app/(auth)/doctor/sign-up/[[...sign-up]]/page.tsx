"use client"

import { SignUp } from '@clerk/nextjs'
import { useUser } from '@clerk/nextjs'
import { useEffect } from 'react'

export default function DoctorSignUpPage() {
  const { user } = useUser()

  useEffect(() => {
    const handleUserSignUp = async () => {
      if (user && !user.unsafeMetadata?.role) {
        try {
          // Set the role to doctor when they sign up through this page
          await user.update({
            unsafeMetadata: {
              ...user.unsafeMetadata,
              role: 'doctor'
            }
          })

          // Create doctor record in MongoDB
          const response = await fetch('/api/auth/create-doctor', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
          })

          if (response.ok) {
            console.log('Doctor record created successfully')
          } else {
            const errorData = await response.json()
            console.error('Failed to create doctor record:', errorData)
          }
        } catch (error) {
          console.error('Error during signup process:', error)
        }
      }
    }

    handleUserSignUp()
  }, [user])

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold text-gray-900">Doctor Registration</h1>
        <p className="text-gray-600">Create your doctor account</p>
      </div>
      <SignUp 
        afterSignUpUrl="/doctor/dashboard"
        appearance={{
          elements: {
            formButtonPrimary: 'bg-emerald-600 hover:bg-emerald-700',
            footerActionLink: 'text-emerald-600 hover:text-emerald-700'
          }
        }}
      />
    </div>
  )
} 