import { NextRequest, NextResponse } from 'next/server'
import { DatabaseService } from '@/lib/db/services/databaseService'

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { appointmentId, summary } = body

    if (!appointmentId) {
      return NextResponse.json(
        { error: 'Appointment ID is required' },
        { status: 400 }
      )
    }

    if (!summary) {
      return NextResponse.json(
        { error: 'Summary is required' },
        { status: 400 }
      )
    }

    // Update the appointment with the new summary (using notes field)
    const updatedAppointment = await DatabaseService.updateAppointment(appointmentId, {
      notes: summary,
      updatedAt: new Date()
    })

    if (!updatedAppointment) {
      return NextResponse.json(
        { error: 'Appointment not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Summary saved successfully',
      data: {
        appointmentId,
        summary
      }
    })

  } catch (error) {
    console.error('Error saving appointment summary:', error)
    return NextResponse.json(
      { error: 'Failed to save summary' },
      { status: 500 }
    )
  }
}
