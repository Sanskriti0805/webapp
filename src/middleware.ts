import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'

const isProtectedRoute = (req: NextRequest) => {
  const url = req.nextUrl.pathname
  // Exclude /patient/dashboard/schedule and its subpages from protection
  if (url.startsWith('/patient/dashboard/schedule')) {
    return false
  }
  // Default protected routes
  return (
    url.startsWith('/dashboard') ||
    (url.startsWith('/patient/dashboard') && !url.startsWith('/patient/dashboard/schedule')) ||
    url.startsWith('/doctor/dashboard')
  )
}

const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/patient/sign-in(.*)',
  '/patient/sign-up(.*)',
  '/doctor/sign-in(.*)',
  '/doctor/sign-up(.*)',
])

export default clerkMiddleware(async (auth, req) => {
  const { userId } = await auth()
  
  // If user is signed in and tries to access auth pages, redirect to dashboard
  if (userId && isPublicRoute(req)) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }
  
  // Protect all dashboard routes - role-based routing will be handled in layouts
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