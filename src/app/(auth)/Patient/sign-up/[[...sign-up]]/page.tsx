import { SignUp } from '@clerk/nextjs'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { LogIn } from 'lucide-react'

export default function PatientSignUpPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Register as Patient</h1>
        <p className="text-gray-600">Create your healthcare account</p>
      </div>
      
      <SignUp
        forceRedirectUrl="/patient/dashboard"
        fallbackRedirectUrl="/patient/dashboard"
        unsafeMetadata={{ role: 'patient' }}
        appearance={{
          elements: {
            formButtonPrimary: 'bg-blue-600 hover:bg-blue-700',
            footerActionLink: 'text-blue-600 hover:text-blue-700'
          }
        }}
      />
      
      <div className="text-center space-y-4">
        <div className="text-sm text-gray-500">
          Already have an account?
        </div>
        <Link href="/patient/sign-in">
          <Button variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50">
            <LogIn className="h-4 w-4 mr-2" />
            Sign In
          </Button>
        </Link>
      </div>
    </div>
  )
}

