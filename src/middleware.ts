import { clerkMiddleware } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'

const isProtectedRoute = (req: NextRequest) => {
  const url = req.nextUrl.pathname
  // Protect booking routes (requires authentication)
  if (url.startsWith('/book')) {
    return true
  }
  // Protect doctor, patient, and staff dashboard routes
  return url.startsWith('/doctor/dashboard') || 
         url.startsWith('/patient/dashboard') || 
         url.startsWith('/staff/dashboard')
}

export default clerkMiddleware(async (auth, req) => {
  // Allow Twilio webhook without authentication
  if (req.nextUrl.pathname.startsWith('/api/webhooks/twilio')) {
    return NextResponse.next()
  }
  
  // Protect routes that require authentication
  if (isProtectedRoute(req)) {
    // auth.protect() will automatically redirect to sign-in with the current URL as redirect_url
    // After sign-in, user will be redirected back to the original page
    await auth.protect()
  }
  
  // Allow everything else to proceed normally
  return NextResponse.next()
})

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
} 