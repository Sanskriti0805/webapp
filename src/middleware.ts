import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'

const isProtectedRoute = (req: NextRequest) => {
  const url = req.nextUrl.pathname
  // Exclude booking and patient routes from protection
  if (url.startsWith('/book') || url.startsWith('/patient/dashboard/schedule')) {
    return false
  }
  // Only protect doctor dashboard routes
  return url.startsWith('/doctor/dashboard')
}

const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/patient/sign-in(.*)',
  '/patient/sign-up(.*)',
  '/doctor/sign-in(.*)',
  '/doctor/sign-up(.*)',
  '/book(.*)',
])

export default clerkMiddleware(async (auth, req) => {
  const { userId } = await auth()
  
  // If user is signed in and tries to access auth pages, redirect to dashboard
  if (userId && isPublicRoute(req)) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }
  
  // Protect only doctor dashboard routes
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