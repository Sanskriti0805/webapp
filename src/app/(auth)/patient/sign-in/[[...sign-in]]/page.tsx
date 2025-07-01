import { SignIn } from '@clerk/nextjs'

export default function PatientSignInPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold text-gray-900">Patient Portal</h1>
        <p className="text-gray-600">Sign in to access your health records</p>
      </div>
      <SignIn 
        afterSignInUrl="/patient/dashboard"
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