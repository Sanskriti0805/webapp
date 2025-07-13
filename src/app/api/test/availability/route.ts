import { NextRequest, NextResponse } from 'next/server'
import { MongoService } from '@/lib/db/mongoService'
import { ServerTimeSlotManager } from '@/lib/utils/serverTimeSlots'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const doctorId = searchParams.get('doctorId')
    
    if (!doctorId) {
      return NextResponse.json(
        { error: 'Doctor ID is required' },
        { status: 400 }
      )
    }

    // Test 1: Get doctor
    const doctor = await MongoService.getDoctorById(doctorId)
    if (!doctor) {
      return NextResponse.json(
        { error: 'Doctor not found' },
        { status: 404 }
      )
    }

    // Test 2: Get appointments for today
    const today = new Date()
    const appointments = await MongoService.getAppointmentsByDoctorAndDate(doctorId, today)

    // Test 3: Generate availability for next 7 days
    const availability = await ServerTimeSlotManager.generateAvailabilityForDays(doctorId, 7)

    // Test 4: Check if a specific slot is available
    const testDate = new Date()
    testDate.setDate(testDate.getDate() + 1) // Tomorrow
    const testStartTime = '09:00'
    const testEndTime = '09:30'
    const isSlotAvailable = await ServerTimeSlotManager.isSlotAvailable(
      doctorId,
      testDate,
      testStartTime,
      testEndTime
    )

    return NextResponse.json({
      success: true,
      tests: {
        doctorFound: !!doctor,
        doctorName: doctor.name,
        appointmentsToday: appointments.length,
        availabilityGenerated: availability.length,
        testSlotAvailable: isSlotAvailable,
        testSlot: {
          date: testDate.toISOString().split('T')[0],
          startTime: testStartTime,
          endTime: testEndTime
        }
      },
      appointments: appointments.map(apt => ({
        id: apt.id,
        startTime: apt.startTime,
        endTime: apt.endTime,
        status: apt.status
      })),
      availability: availability.slice(0, 3) // First 3 days
    })
  } catch (error) {
    console.error('Test error:', error)
    return NextResponse.json(
      { error: 'Test failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
} 