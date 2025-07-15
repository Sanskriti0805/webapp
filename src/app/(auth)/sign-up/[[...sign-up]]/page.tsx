"use client"

import React from 'react'
import { SignUp } from '@clerk/nextjs'
import { Button } from '@/components/ui/button'
import { LogIn } from 'lucide-react'
import Link from 'next/link'

export default function SignUpPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-6 bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 dark:from-slate-950 dark:via-blue-950/30 dark:to-indigo-950/20">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Sign Up</h1>
        <p className="text-gray-600">Create your account</p>
      </div>
      <SignUp 
        afterSignUpUrl="/dashboard"
        appearance={{
          elements: {
            formButtonPrimary: 'bg-emerald-600 hover:bg-emerald-700',
            footerActionLink: 'text-emerald-600 hover:text-emerald-700'
          }
        }}
      />
      <div className="text-center space-y-4">
        <div className="text-sm text-gray-500">
          Already have an account?
        </div>
        <Link href="/sign-in">
          <Button variant="outline" className="border-emerald-600 text-emerald-600 hover:bg-emerald-50">
            <LogIn className="h-4 w-4 mr-2" />
            Sign In
          </Button>
        </Link>
      </div>
    </div>
  )
} 