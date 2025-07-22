import { NextRequest, NextResponse } from 'next/server'
import { MongoService } from '@/lib/db/mongoService'
import { ServerTimeSlotManager } from '@/lib/utils/serverTimeSlots'

interface DebugInfo {
  doctor: {
    id: string
    name: string
    availability: unknown
  }
  date: string
  appointments?: unknown[]
  timeSlots?: unknown[]
  allAppointments?: unknown[]
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const doctorId = searchParams.get('doctorId')
    const date = searchParams.get('date')
    
    if (!doctorId) {
      return NextResponse.json(
        { error: 'Doctor ID is required' },
        { status: 400 }
      )
    }

    // Get doctor details
    const doctor = await MongoService.getDoctorById(doctorId)
    if (!doctor) {
      return NextResponse.json(
        { error: 'Doctor not found' },
        { status: 404 }
      )
    }

    const debugInfo: DebugInfo = {
      doctor: {
        id: doctor.id,
        name: doctor.name,
        availability: doctor.availability
      },
      date: date || new Date().toISOString().split('T')[0]
    }

    if (date) {
      // Get appointments for specific date
      const targetDate = new Date(date)
      const appointments = await MongoService.getAppointmentsByDoctorAndDate(doctorId, targetDate)
      
      debugInfo.appointments = appointments.map(apt => ({
        id: apt.id,
        startTime: apt.startTime,
        endTime: apt.endTime,
        status: apt.status,
        date: apt.date
      }))

      // Generate time slots for this date
      const daySchedule = ServerTimeSlotManager.generateTimeSlots(
        targetDate,
        doctor.availability || [],
        appointments
      )
      
      debugInfo.timeSlots = daySchedule.slots
    } else {
      // Get all appointments for the doctor
      const allAppointments = await MongoService.getAppointmentsByDoctor(doctorId)
      debugInfo.allAppointments = allAppointments.map(apt => ({
        id: apt.id,
        startTime: apt.startTime,
        endTime: apt.endTime,
        status: apt.status,
        date: apt.date
      }))
    }

    return NextResponse.json({
      success: true,
      debugInfo
    })
  } catch (error) {
    console.error('Debug error:', error)
    return NextResponse.json(
      { error: 'Debug failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
} 