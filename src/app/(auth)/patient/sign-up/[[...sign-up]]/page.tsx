"use client"

import { SignUp } from '@clerk/nextjs'
import { useUser } from '@clerk/nextjs'
import { useEffect } from 'react'

export default function PatientSignUpPage() {
  const { user } = useUser()

  useEffect(() => {
    const handleUserSignUp = async () => {
      if (user && !user.unsafeMetadata?.role) {
        try {
          // Set the role to patient when they sign up through this page
          await user.update({
            unsafeMetadata: {
              ...user.unsafeMetadata,
              role: 'patient'
            }
          })

          // Create patient record in MongoDB
          const response = await fetch('/api/auth/create-patient', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
          })

          if (response.ok) {
            console.log('Patient record created successfully')
          } else {
            const errorData = await response.json()
            console.error('Failed to create patient record:', errorData)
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
        <h1 className="text-2xl font-bold text-gray-900">Patient Registration</h1>
        <p className="text-gray-600">Create your patient account</p>
      </div>
      <SignUp 
        afterSignUpUrl="/patient/dashboard"
        appearance={{
          elements: {
            formButtonPrimary: 'bg-blue-600 hover:bg-blue-700',
            footerActionLink: 'text-blue-600 hover:text-blue-700'
          }
        }}
      />
    </div>
  )
} 