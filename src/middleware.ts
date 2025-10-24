import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'

const isProtectedRoute = (req: NextRequest) => {
  const url = req.nextUrl.pathname
  // Exclude booking routes from protection
  if (url.startsWith('/book')) {
    return false
  }
  // Protect doctor, patient, and staff dashboard routes
  return url.startsWith('/doctor/dashboard') || 
         url.startsWith('/patient/dashboard') || 
         url.startsWith('/staff/dashboard')
}

const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/doctor/sign-in(.*)',
  '/doctor/sign-up(.*)',
  '/patient/sign-in(.*)',
  '/patient/sign-up(.*)',
  '/staff/sign-in(.*)',
  '/staff/sign-up(.*)',
  '/book(.*)',
])

export default clerkMiddleware(async (auth, req) => {
  // Allow Twilio webhook without authentication
  if (req.nextUrl.pathname.startsWith('/api/webhooks/twilio')) {
    return NextResponse.next()
  }
  
  const { userId } = await auth()
  
  // If user is signed in and tries to access auth pages, redirect to appropriate dashboard
  if (userId && isPublicRoute(req)) {
    const url = req.nextUrl.pathname
    
    // Redirect to appropriate dashboard based on the auth page they're on
    if (url.includes('/patient/')) {
      return NextResponse.redirect(new URL('/patient/dashboard', req.url))
    } else if (url.includes('/staff/')) {
      return NextResponse.redirect(new URL('/staff/dashboard', req.url))
    } else if (url.includes('/doctor/')) {
      return NextResponse.redirect(new URL('/doctor/dashboard', req.url))
    }
    // Default fallback (shouldn't reach here normally)
    return NextResponse.redirect(new URL('/book', req.url))
  }
  
  // Protect doctor, patient, and staff dashboard routes
  if (isProtectedRoute(req)) {
    await auth.protect()
  }
})

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
} 