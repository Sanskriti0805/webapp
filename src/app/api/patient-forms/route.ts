import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@clerk/nextjs/server'
import { prisma } from '@/lib/db/prisma'

// Set timeout to 30 seconds to prevent data loss
export const maxDuration = 30

// Get all patient form submissions (for staff)
export async function GET(request: NextRequest) {
  try {
    const user = await currentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // TODO: Re-enable proper staff role validation once staff records are finalized.
    // TEMPORARY: Allow all Clerk-authenticated users to access patient forms
    /* ORIGINAL CODE - COMMENTED OUT FOR TEMPORARY ACCESS
    // Check if user is staff
    const staff = await prisma.staff.findUnique({
      where: { clerkUserId: user.id }
    })

    if (!staff) {
      return NextResponse.json(
        { error: 'Unauthorized - Staff only' },
        { status: 403 }
      )
    }
    */

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')

    // Build where clause - if status is null, fetch all forms
    const whereClause = status ? { status } : {}

    const submissions = await prisma.patientFormSubmission.findMany({
      where: whereClause,
      include: {
        patient: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({
      success: true,
      data: submissions
    })

  } catch (error) {
    console.error('Error fetching patient forms:', error)
    return NextResponse.json(
      { error: 'Failed to fetch patient forms' },
      { status: 500 }
    )
  }
}

// Submit patient form (PUBLIC - No authentication required for guest bookings)
export async function POST(request: NextRequest) {
  try {
    const formData = await request.json()

    // Optional: Check if user is logged in
    const user = await currentUser()
    
    let patientId = null
    
    // If user is logged in, try to link to their patient record
    if (user) {
      const patient = await prisma.patient.findUnique({
        where: { clerkUserId: user.id }
      })
      patientId = patient?.id || null
      
      // Check if this user already submitted a form
      if (patientId) {
        const existingSubmission = await prisma.patientFormSubmission.findFirst({
          where: { patientId: patientId }
        })
        
        if (existingSubmission) {
          return NextResponse.json(
            { error: 'Form already submitted', data: existingSubmission },
            { status: 409 }
          )
        }
      }
    }

    // Create form submission (works for both guests and logged-in users)
    const submissionData: any = {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      dateOfBirth: new Date(formData.dateOfBirth),
      gender: formData.gender, // Required field
      // Optional address fields
      street: formData.street || null,
      city: formData.city || null,
      state: formData.state || null,
      zipCode: formData.zipCode || null,
      // Optional emergency contact fields
      emergencyContactName: formData.emergencyContactName || null,
      emergencyContactPhone: formData.emergencyContactPhone || null,
      emergencyContactRelationship: formData.emergencyContactRelationship || null,
      // Medical and insurance fields set to empty/null
      medicalHistory: [],
      allergies: [],
      currentMedications: [],
      insuranceProvider: null,
      insurancePolicyNumber: null,
      insuranceGroupNumber: null,
      status: 'pending'
    }
    
    // If patient is logged in and has a patient record, connect it using Prisma relation
    if (patientId) {
      submissionData.patient = {
        connect: { id: patientId }
      }
    }
    // For guest users, patientId will remain undefined (no relation)
    
    const submission = await prisma.patientFormSubmission.create({
      data: submissionData
    })

    return NextResponse.json({
      success: true,
      data: submission
    }, { status: 201 })

  } catch (error) {
    console.error('Error creating patient form:', error)
    return NextResponse.json(
      { error: 'Failed to submit form' },
      { status: 500 }
    )
  }
}

