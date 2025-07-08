import { NextRequest, NextResponse } from 'next/server'
import { MongoService } from '@/lib/db/mongoService'
import { AppointmentStatus, AppointmentType, PaymentStatus } from '@/lib/db/schema'
import type { Appointment } from '@/lib/db/schema'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const patientId = searchParams.get('patientId')
    const doctorId = searchParams.get('doctorId')
    const date = searchParams.get('date')

    let appointments: Appointment[]
    if (patientId) {
      appointments = await MongoService.getAppointmentsByPatient(patientId)
    } else if (doctorId) {
      appointments = await MongoService.getAppointmentsByDoctor(doctorId)
    } else if (date) {
      appointments = await MongoService.getAppointmentsByDate(new Date(date))
    } else {
      // Return all appointments (you might want to limit this in production)
      appointments = []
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
    const {
      patientId,
      doctorId,
      date,
      startTime,
      endTime,
      type = AppointmentType.CONSULTATION,
      reason,
      symptoms,
      paymentAmount,
      stripeSessionId,
      stripePaymentIntentId,
      guestName,
      guestEmail,
      guestPhone
    } = body

    // Validate required fields
    if (!doctorId || !date || !startTime || !endTime || !reason) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }
    // Require either patientId or all guest fields
    if (!patientId && !(guestName && guestEmail && guestPhone)) {
      return NextResponse.json(
        { error: 'Either patientId or guestName, guestEmail, and guestPhone are required.' },
        { status: 400 }
      )
    }

    // Check for time slot conflicts using MongoDB
    const appointmentDate = new Date(date)
    const hasConflict = await MongoService.checkAppointmentConflict(
      doctorId,
      appointmentDate,
      startTime,
      endTime
    )

    if (hasConflict) {
      console.log(`Conflict detected for doctor ${doctorId} on ${date} at ${startTime}-${endTime}`)
      return NextResponse.json(
        { error: 'This time slot is already booked. Please select a different time.' },
        { status: 409 }
      )
    }

    // Additional check: Verify no existing appointment with same Stripe session
    if (stripeSessionId) {
      const existingAppointments = await MongoService.getAppointmentsByPatient(patientId)
      const existingWithSession = existingAppointments.find(apt => apt.stripeSessionId === stripeSessionId)
      
      if (existingWithSession) {
        console.log(`Appointment with session ${stripeSessionId} already exists`)
        return NextResponse.json(
          { success: true, data: existingWithSession },
          { status: 200 }
        )
      }
    }

    // Create the appointment
    const appointment = await MongoService.createAppointment({
      patientId,
      doctorId,
      date: new Date(date),
      startTime,
      endTime,
      status: AppointmentStatus.SCHEDULED,
      type,
      reason,
      symptoms: symptoms || [],
      paymentStatus: stripeSessionId ? PaymentStatus.PAID : PaymentStatus.PENDING,
      paymentAmount: paymentAmount || 0,
      stripeSessionId,
      stripePaymentIntentId,
      reminderSent: false,
      followUpRequired: false,
      guestName,
      guestEmail,
      guestPhone
    })

    console.log(`Created appointment: ${appointment.id} for patient ${patientId} with doctor ${doctorId}`)

    return NextResponse.json({
      success: true,
      data: appointment
    }, { status: 201 })

  } catch (error) {
    console.log('Error creating appointment:', error)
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

    const updatedAppointment = await MongoService.updateAppointment(id, updates)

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

    const deleted = await MongoService.deleteAppointment(id)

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