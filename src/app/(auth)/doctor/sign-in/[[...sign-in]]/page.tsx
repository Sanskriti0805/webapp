import { SignIn } from '@clerk/nextjs'

export default function DoctorSignInPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold text-gray-900">Doctor Portal</h1>
        <p className="text-gray-600">Sign in to access your practice management</p>
      </div>
      <SignIn 
        afterSignInUrl="/doctor/dashboard"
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