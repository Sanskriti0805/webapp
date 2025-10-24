import { SignIn } from '@clerk/nextjs'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { UserPlus } from 'lucide-react'

export default function PatientSignInPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Patient Portal</h1>
        <p className="text-gray-600">Access your healthcare dashboard</p>
      </div>
      
      <SignIn
        forceRedirectUrl="/patient/dashboard"
        fallbackRedirectUrl="/patient/dashboard"
        appearance={{
          elements: {
            formButtonPrimary: 'bg-blue-600 hover:bg-blue-700',
            footerActionLink: 'text-blue-600 hover:text-blue-700'
          }
        }}
      />
      
      <div className="text-center space-y-4">
        <div className="text-sm text-gray-500">
          Don&apos;t have an account yet?
        </div>
        <Link href="/patient/sign-up">
          <Button variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50">
            <UserPlus className="h-4 w-4 mr-2" />
            Register as Patient
          </Button>
        </Link>
      </div>
    </div>
  )
}

