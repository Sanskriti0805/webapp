import { NextRequest, NextResponse } from 'next/server'
import { DatabaseService } from '@/lib/db/services/databaseService'
import { appointmentQuerySchema, appointmentBookingSchema, guestAppointmentSchema } from '@/lib/validation/schemas'
import { APPOINTMENT_STATUS, APPOINTMENT_TYPE, PAYMENT_STATUS } from '../../../../types'
import { sendAppointmentConfirmationEmail } from '@/lib/email'
// Global types are now available without imports

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // Server-side validation of query parameters
    const queryData = {
      patientId: searchParams.get('patientId'),
      doctorId: searchParams.get('doctorId'),
      date: searchParams.get('date'),
      status: searchParams.get('status') as 'scheduled' | 'completed' | 'cancelled' | 'no-show' | undefined
    }
    
    const validationResult = appointmentQuerySchema.safeParse(queryData)
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Invalid query parameters',
          details: validationResult.error.errors 
        },
        { status: 400 }
      )
    }

    const { patientId, doctorId, date, status } = validationResult.data

    let appointments: Appointment[]
    if (patientId) {
      appointments = await DatabaseService.getAppointments({ patientId })
    } else if (doctorId) {
      appointments = await DatabaseService.getAppointments({ doctorId })
    } else if (date) {
      appointments = await DatabaseService.getAppointments({ date: new Date(date) })
    } else {
      // Return all appointments (you might want to limit this in production)
      appointments = await DatabaseService.getAppointments()
    }

    // Filter by status if provided
    if (status) {
      appointments = appointments.filter(apt => apt.status === status)
    }

    console.log('appointments', appointments)
    return NextResponse.json({
      success: true,
      data: appointments
    })
  } catch (error) {
    console.error('Error fetching appointments:', error)
    return NextResponse.json(
      { error: 'Failed to fetch appointments' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Determine if this is a guest or regular appointment
    const isGuestAppointment = body.guestName && body.guestEmail && body.guestPhone
    
    // Server-side validation
    let validationResult
    if (isGuestAppointment) {
      validationResult = guestAppointmentSchema.safeParse(body)
    } else {
      validationResult = appointmentBookingSchema.safeParse(body)
    }
    
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Validation failed',
          details: validationResult.error.errors 
        },
        { status: 400 }
      )
    }

    const validatedData = validationResult.data
    const {
      patientId,
      doctorId,
      date,
      startTime,
      endTime,
      type = APPOINTMENT_TYPE.CONSULTATION,
      consultationType = 'physical',
      reason,
      symptoms,
      paymentAmount = 0,
      stripeSessionId,
      stripePaymentIntentId,
    } = validatedData

    // Extract guest fields if this is a guest appointment
    let guestName: string | undefined
    let guestEmail: string | undefined
    let guestPhone: string | undefined

    if (isGuestAppointment && 'guestName' in validatedData) {
      const guestData = validatedData as typeof validatedData & { guestName: string; guestEmail: string; guestPhone: string }
      guestName = guestData.guestName
      guestEmail = guestData.guestEmail
      guestPhone = guestData.guestPhone
    }

    // If guest appointment, create a guest patient record first
    let resolvedPatientId = patientId as string | undefined
    if (isGuestAppointment && !resolvedPatientId) {
      try {
        const now = new Date()
        // First try to find existing patient by composite key
        try {
          const existing = await DatabaseService.getPatientByNameEmailPhone(guestName!, guestEmail!, guestPhone!)
          if (existing) {
            resolvedPatientId = (existing as { id: string }).id
          }
        } catch (lookupErr) {
          console.warn('Patient lookup by composite key failed:', lookupErr)
        }

        if (!resolvedPatientId) {
          const guestPatientPayload: {
            clerkUserId: string
            name: string
            email: string
            phone: string
            dateOfBirth: Date
            gender: string
            address: { street: string; city: string; state: string; zipCode: string }
            emergencyContact: { name: string; phone: string; relationship: string }
            medicalHistory: string[]
            allergies: string[]
            currentMedications: string[]
            insuranceInfo: { provider: string | null; policyNumber: string | null; groupNumber: string | null }
            isActive: boolean
            type?: string
          } = {
            clerkUserId: `guest_${now.getTime()}_${Math.random().toString(36).slice(2)}`,
            name: guestName!,
            email: guestEmail!,
            phone: guestPhone!,
            dateOfBirth: new Date('1990-01-01'),
            gender: 'other',
            address: {
              street: 'N/A',
              city: 'N/A',
              state: 'N/A',
              zipCode: '00000',
            },
            emergencyContact: {
              name: 'N/A',
              phone: '+10000000000',
              relationship: 'N/A',
            },
            medicalHistory: [],
            allergies: [],
            currentMedications: [],
            insuranceInfo: {
              provider: null,
              policyNumber: null,
              groupNumber: null,
            },
            isActive: true,
            type: 'guest',
          }
          const createdGuestPatient = await DatabaseService.createPatient(guestPatientPayload)
          const createdGuestPatientId = (createdGuestPatient as { id: string }).id
          resolvedPatientId = createdGuestPatientId
        }
      } catch (guestErr) {
        console.error('Failed to create or resolve guest patient record:', guestErr)
        // Continue without patientId if creation fails; appointment will still be created as guest
      }
    }

    // Check for time slot conflicts using MongoDB
    // Create date in local timezone to avoid timezone issues
    const [year, month, day] = date.split('-').map(Number)
    const appointmentDate = new Date(year, month - 1, day)
    console.log(`Checking conflict for doctor ${doctorId} on ${date} (${appointmentDate.toDateString()}) at ${startTime}-${endTime}`)
    
    // For now, we'll skip conflict checking as it's not implemented in the new service
    // TODO: Implement conflict checking in PrismaService
    const hasConflict = false

    if (hasConflict) {
      console.log(`Conflict detected for doctor ${doctorId} on ${date} at ${startTime}-${endTime}`)
      
      // Get existing appointments for debugging
      // TODO: Implement date-specific appointment filtering in PrismaService
      const existingAppointments = await DatabaseService.getAppointments({ doctorId })
      console.log('Existing appointments on this date:', existingAppointments.map(apt => ({
        id: apt.id,
        startTime: apt.startTime,
        endTime: apt.endTime,
        status: apt.status
      })))
      
      return NextResponse.json(
        { error: 'This time slot is already booked. Please select a different time.' },
        { status: 409 }
      )
    }

    console.log(`No conflict detected, proceeding with appointment creation`)

    // Additional check: Verify no existing appointment with same Stripe session
    if (stripeSessionId) {
      const existingAppointments = await DatabaseService.getAppointments({ doctorId })
      const existingWithSession = existingAppointments.find(apt => apt.stripeSessionId === stripeSessionId)
      
      if (existingWithSession) {
        console.log(`Appointment with session ${stripeSessionId} already exists`)
        return NextResponse.json(
          { success: true, data: existingWithSession },
          { status: 200 }
        )
      }
    }

    // Create appointment data
    const appointmentData = {
      patientId: resolvedPatientId,
      doctorId,
      date: appointmentDate,
      startTime,
      endTime,
      type,
      consultationType,
      reason,
      symptoms: symptoms ? [symptoms] : [],
      status: APPOINTMENT_STATUS.SCHEDULED,
      paymentStatus: stripeSessionId ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
      paymentAmount,
      stripeSessionId,
      stripePaymentIntentId,
      guestName,
      guestEmail,
      guestPhone,
      reminderSent: false,
      followUpRequired: false,
    }

    // Create the appointment
    const newAppointment = await DatabaseService.createAppointment(appointmentData)

    // Send email with meeting room link after successful appointment creation
    try {
      // Create meeting room URL
      const meetingRoomUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/consultation/appointment-${newAppointment.id}?patientName=${encodeURIComponent(guestName || 'Patient')}&doctorName=${encodeURIComponent('Doctor')}&date=${encodeURIComponent(date)}&time=${encodeURIComponent(startTime)}&appointmentId=${newAppointment.id}`

      // Get doctor information for email
      let doctorName = 'Doctor'
      try {
        const doctor = await DatabaseService.getDoctorById(doctorId)
        if (doctor) {
          doctorName = doctor.name
        }
      } catch (error) {
        console.warn('Could not fetch doctor information for email:', error)
      }

      // Send confirmation email with meeting room link
      if (guestEmail) {
        await sendAppointmentConfirmationEmail({
          patientName: guestName || 'Patient',
          patientEmail: guestEmail,
          doctorName,
          appointmentDate: date,
          appointmentTime: startTime,
          meetingRoomUrl,
          appointmentId: newAppointment.id
        })
        console.log('Appointment confirmation email sent to:', guestEmail)
      }
    } catch (emailError) {
      // Don't fail the appointment creation if email fails
      console.error('Failed to send confirmation email:', emailError)
    }

    return NextResponse.json({
      success: true,
      data: newAppointment
    }, { status: 201 })

  } catch (error) {
    console.error('Error creating appointment:', error)
    return NextResponse.json(
      { error: 'Failed to create appointment' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json(
        { error: 'Appointment ID is required' },
        { status: 400 }
      )
    }

    const updatedAppointment = await DatabaseService.updateAppointment(id, updates)

    if (!updatedAppointment) {
      return NextResponse.json(
        { error: 'Appointment not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: updatedAppointment
    })

  } catch (error) {
    console.error('Error updating appointment:', error)
    return NextResponse.json(
      { error: 'Failed to update appointment' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Appointment ID is required' },
        { status: 400 }
      )
    }

    const deleted = await DatabaseService.deleteAppointment(id)

    if (!deleted) {
      return NextResponse.json(
        { error: 'Appointment not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Appointment deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting appointment:', error)
    return NextResponse.json(
      { error: 'Failed to delete appointment' },
      { status: 500 }
    )
  }
} 