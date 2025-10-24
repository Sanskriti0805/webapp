import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@clerk/nextjs/server'
import { prisma } from '@/lib/db/prisma'

// Set timeout to 30 seconds to prevent data loss
export const maxDuration = 30

// Update patient form submission (for staff)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await currentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // TODO: Re-enable proper staff role validation once staff records are finalized.
    // TEMPORARY: Allow all Clerk-authenticated users to update patient forms
    // Note: staffId will be null since we're not checking for staff record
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

    const { id } = await params
    const { status, notes, appointmentId } = await request.json()

    const updatedSubmission = await prisma.patientFormSubmission.update({
      where: { id },
      data: {
        status,
        notes,
        appointmentId,
        staffId: null // TEMPORARY: Set to null since we're not verifying staff
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedSubmission
    })

  } catch (error) {
    console.error('Error updating patient form:', error)
    return NextResponse.json(
      { error: 'Failed to update form' },
      { status: 500 }
    )
  }
}

