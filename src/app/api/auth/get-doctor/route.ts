import { NextResponse } from 'next/server'
import { currentUser } from '@clerk/nextjs/server'
import { DatabaseService } from '@/lib/db/services/databaseService'

export async function GET() {
  try {
    // Get the authenticated user from Clerk
    const user = await currentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get existing doctor record
    const doctor = await DatabaseService.getDoctorByClerkUserId(user.id)
    
    if (!doctor) {
      // Return 200 with null data instead of 404, so the UI can handle it gracefully
      return NextResponse.json({
        success: true,
        data: null,
        message: 'Doctor record not found. Please complete your profile.'
      })
    }

    return NextResponse.json({
      success: true,
      data: doctor
    })

  } catch (error) {
    console.error('Error fetching doctor record:', error)
    
    // Provide more detailed error information
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const isDatabaseError = errorMessage.includes('database') || 
                           errorMessage.includes('connection') ||
                           errorMessage.includes('timeout') ||
                           errorMessage.includes('P1001')
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch doctor record',
        message: isDatabaseError 
          ? 'Database connection error. Please check your database configuration.' 
          : errorMessage,
        details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
      },
      { status: 500 }
    )
  }
} 