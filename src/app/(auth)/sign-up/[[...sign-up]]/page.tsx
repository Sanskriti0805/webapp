"use client"

import React, { useState } from 'react'
import { SignUp, useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Users, Stethoscope, ArrowRight, CheckCircle2 } from 'lucide-react'

const ROLE_OPTIONS = [
  {
    key: 'patient',
    title: 'I am a Patient',
    description: 'Access your medical records, appointments, and health information.',
    icon: <Users className="h-8 w-8 text-blue-600" />,
    color: 'blue',
  },
  {
    key: 'doctor',
    title: 'I am a Doctor',
    description: 'Manage patients, appointments, and medical records.',
    icon: <Stethoscope className="h-8 w-8 text-emerald-600" />,
    color: 'emerald',
  },
]

export default function SignUpFlow() {
  const [selectedRole, setSelectedRole] = useState<string | null>(null)
  const [signUpComplete, setSignUpComplete] = useState(false)
  const { user } = useUser()
  const router = useRouter()

  // After sign up, set role and create record
  React.useEffect(() => {
    const finishRegistration = async () => {
      if (user && selectedRole && !signUpComplete) {
        // Set role in Clerk metadata
        await user.update({
          unsafeMetadata: {
            ...user.unsafeMetadata,
            role: selectedRole,
          },
        })
        // Create record in DB
        if (selectedRole === 'doctor') {
          await fetch('/api/auth/create-doctor', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
          router.replace('/doctor/dashboard')
        } else {
          await fetch('/api/auth/create-patient', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
          router.replace('/patient/dashboard')
        }
        setSignUpComplete(true)
      }
    }
    finishRegistration()
  }, [user, selectedRole, signUpComplete, router])

  if (!selectedRole) {
    // Step 1: Role selection
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 dark:from-slate-950 dark:via-blue-950/30 dark:to-indigo-950/20 p-4">
        <div className="w-full max-w-2xl space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">Create Your Account</h1>
            <p className="text-gray-600 dark:text-gray-300">First, choose your role:</p>
          </div>
          <div className="grid md:grid-cols-2 gap-8">
            {ROLE_OPTIONS.map((role) => (
              <Card
                key={role.key}
                tabIndex={0}
                role="button"
                aria-pressed={selectedRole === role.key}
                onClick={() => setSelectedRole(role.key)}
                onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && setSelectedRole(role.key)}
                className={`group transition-all duration-300 transform border-0 shadow-lg bg-white/80 backdrop-blur-sm cursor-pointer focus:ring-2 focus:ring-blue-400 outline-none relative overflow-hidden
                  ${selectedRole === role.key ? 'ring-4 ring-blue-300 scale-105' : 'hover:shadow-2xl hover:-translate-y-1'}
                `}
              >
                <CardHeader className="text-center pb-4">
                  <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-4 transition-colors ${role.color === 'blue' ? 'bg-blue-100 group-hover:bg-blue-200' : 'bg-emerald-100 group-hover:bg-emerald-200'}`}>{role.icon}</div>
                  <CardTitle className="text-2xl font-bold text-gray-900 flex items-center justify-center gap-2">
                    {role.title}
                    {selectedRole === role.key && <CheckCircle2 className="h-6 w-6 text-green-500 animate-bounce-in" />}
                  </CardTitle>
                  <CardDescription className="text-gray-600 mt-2">{role.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    onClick={e => {
                      e.stopPropagation();
                      setSelectedRole(role.key)
                    }}
                    className={`w-full ${role.color === 'blue' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-600 hover:bg-emerald-700'} text-white flex items-center justify-center transition-all duration-200`}
                  >
                    Continue as {role.key.charAt(0).toUpperCase() + role.key.slice(1)}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Step 2: Sign up form
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-6 bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 dark:from-slate-950 dark:via-blue-950/30 dark:to-indigo-950/20">
      <div className="text-center space-y-2">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">Sign Up as a {selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)}</h1>
        <p className="text-gray-600 dark:text-gray-300">Fill in your details to get started</p>
      </div>
      <div className="w-full max-w-md rounded-xl shadow-xl bg-white/80 backdrop-blur p-6 border border-blue-100">
        <SignUp
          afterSignUpUrl="/sign-up"
          appearance={{
            elements: {
              formButtonPrimary: 'bg-blue-600 hover:bg-blue-700',
              footerActionLink: 'text-blue-600 hover:text-blue-700',
              card: 'shadow-none',
            },
          }}
        />
      </div>
    </div>
  )
} 