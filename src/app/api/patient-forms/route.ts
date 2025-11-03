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

// Validation helper for form data
const validateFormData = (data: any): { valid: boolean; errors: string[] } => {
  const errors: string[] = []

  if (!data.name || typeof data.name !== 'string' || data.name.trim().length < 2) {
    errors.push('Name must be at least 2 characters')
  }

  if (!data.email || typeof data.email !== 'string') {
    errors.push('Valid email is required')
  } else {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(data.email)) {
      errors.push('Invalid email format')
    }
  }

  if (!data.phone || typeof data.phone !== 'string') {
    errors.push('Valid phone number is required')
  }

  if (!data.dateOfBirth) {
    errors.push('Date of birth is required')
  }

  if (!data.gender || !['male', 'female', 'other'].includes(data.gender)) {
    errors.push('Gender is required and must be one of: male, female, other')
  }

  return { valid: errors.length === 0, errors }
}

/**
 * Submit patient form
 * REQUIRES AUTHENTICATION - No guest users allowed
 * Patient profile must exist (created in basic profile step)
 */
export async function POST(request: NextRequest) {
  try {
    // Check authentication FIRST
    const user = await currentUser()
    if (!user) {
      console.warn('[PATIENT-FORM] Unauthenticated user attempted to submit form')
      return NextResponse.json(
        { 
          success: false,
          error: 'Authentication required. Please sign in to submit a patient form.',
          requiresAuth: true 
        },
        { status: 401 }
      )
    }

    console.log(`[PATIENT-FORM] Processing form for authenticated user: ${user.id}`)

    // Parse request body
    let formData: any
    try {
      formData = await request.json()
    } catch (parseError) {
      console.error('[PATIENT-FORM] Invalid JSON in request body')
      return NextResponse.json(
        { 
          success: false,
          error: 'Invalid request body - must be valid JSON' 
        },
        { status: 400 }
      )
    }

    // Validate form data
    const validation = validateFormData(formData)
    if (!validation.valid) {
      console.warn('[PATIENT-FORM] Validation failed:', validation.errors)
      return NextResponse.json(
        { 
          success: false,
          error: 'Validation failed',
          details: validation.errors 
        },
        { status: 400 }
      )
    }

    // Patient profile MUST exist
    const patient = await prisma.patient.findUnique({
      where: { clerkUserId: user.id }
    })
    
    if (!patient) {
      console.warn(`[PATIENT-FORM] Patient profile not found for user: ${user.id}`)
      return NextResponse.json(
        { 
          success: false,
          error: 'Patient profile not found. Please complete your basic profile first.',
          requiresProfileCreation: true 
        },
        { status: 400 }
      )
    }
    
    const patientId = patient.id
    console.log(`[PATIENT-FORM] Form linked to patient: ${patientId}`)
    
    // Update patient record with latest form data (keeps info current)
    try {
      await prisma.patient.update({
        where: { id: patient.id },
        data: {
          // Update contact info if changed
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          // Update extended fields
          street: formData.street || patient.street,
          city: formData.city || patient.city,
          state: formData.state || patient.state,
          zipCode: formData.zipCode || patient.zipCode,
          emergencyContactName: formData.emergencyContactName || patient.emergencyContactName,
          emergencyContactPhone: formData.emergencyContactPhone || patient.emergencyContactPhone,
          emergencyContactRelationship: formData.emergencyContactRelationship || patient.emergencyContactRelationship,
          // Update arrays if provided
          medicalHistory: formData.medicalHistory && formData.medicalHistory.length > 0 
            ? formData.medicalHistory 
            : patient.medicalHistory,
          allergies: formData.allergies && formData.allergies.length > 0 
            ? formData.allergies 
            : patient.allergies,
          currentMedications: formData.currentMedications && formData.currentMedications.length > 0 
            ? formData.currentMedications 
            : patient.currentMedications,
          insuranceProvider: formData.insuranceProvider || patient.insuranceProvider,
          insurancePolicyNumber: formData.insurancePolicyNumber || patient.insurancePolicyNumber,
          insuranceGroupNumber: formData.insuranceGroupNumber || patient.insuranceGroupNumber,
        }
      })
      
      console.log(`[PATIENT-FORM] Patient record updated: ${patient.id}`)
    } catch (updateError) {
      console.error('[PATIENT-FORM] Failed to update patient record:', updateError)
      // Continue with form submission even if update fails
    }
    
    // Create form submission (snapshot of current state)
    const submission = await prisma.patientFormSubmission.create({
      data: {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        dateOfBirth: new Date(formData.dateOfBirth),
        gender: formData.gender,
        street: formData.street?.trim() || null,
        city: formData.city?.trim() || null,
        state: formData.state?.trim() || null,
        zipCode: formData.zipCode?.trim() || null,
        emergencyContactName: formData.emergencyContactName?.trim() || null,
        emergencyContactPhone: formData.emergencyContactPhone?.trim() || null,
        emergencyContactRelationship: formData.emergencyContactRelationship?.trim() || null,
        medicalHistory: formData.medicalHistory || [],
        allergies: formData.allergies || [],
        currentMedications: formData.currentMedications || [],
        insuranceProvider: formData.insuranceProvider?.trim() || null,
        insurancePolicyNumber: formData.insurancePolicyNumber?.trim() || null,
        insuranceGroupNumber: formData.insuranceGroupNumber?.trim() || null,
        status: 'pending',
        // Link to patient record (always exists for authenticated users)
        patient: {
          connect: { id: patientId }
        }
      },
      include: {
        patient: {
          select: {
            id: true,
            name: true,
            email: true,
            type: true
          }
        }
      }
    })

    console.log(`[PATIENT-FORM] Form submission created: ${submission.id} (linked to patient: ${patientId})`)

    return NextResponse.json({
      success: true,
      data: submission,
      message: 'Form submitted successfully. Our staff will contact you soon to schedule your appointment.'
    }, { status: 201 })

  } catch (error: any) {
    console.error('[PATIENT-FORM] Unexpected error:', error)
    
    // Handle specific Prisma errors
    if (error.code === 'P2002') {
      return NextResponse.json(
        { 
          success: false,
          error: 'A submission with this information already exists' 
        },
        { status: 409 }
      )
    }
    
    return NextResponse.json(
      { 
        success: false,
        error: 'An unexpected error occurred while submitting your form. Please try again.' 
      },
      { status: 500 }
    )
  }
}

