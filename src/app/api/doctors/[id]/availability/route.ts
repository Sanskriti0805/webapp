import { NextRequest, NextResponse } from 'next/server'
import { MongoService } from '@/lib/db/mongoService'
import { ServerTimeSlotManager } from '@/lib/utils/serverTimeSlots'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: doctorId } = await params
    const { searchParams } = new URL(request.url)
    
    // Validate doctor exists
    const doctor = await MongoService.getDoctorById(doctorId)
    if (!doctor) {
      return NextResponse.json(
        { error: 'Doctor not found' },
        { status: 404 }
      )
    }

    // Use doctor's advance booking days setting, with fallback to 14 days
    const requestedDays = parseInt(searchParams.get('days') || '0')
    const doctorAdvanceDays = doctor.advanceBookingDays || 14
    const maxDays = requestedDays > 0 ? Math.min(requestedDays, doctorAdvanceDays) : doctorAdvanceDays

    // Generate availability using server-side manager
    // We need to generate more days to account for days when doctor is not available
    const generateDays = Math.min(maxDays * 2, 30) // Generate up to 2x the requested days to account for unavailable days
    const availability = await ServerTimeSlotManager.generateAvailabilityForDays(
      doctorId,
      generateDays
    )

    // Limit the response to the requested number of available days
    const limitedAvailability = availability.slice(0, maxDays)

    return NextResponse.json({
      success: true,
      data: {
        doctorId,
        doctorName: doctor.name,
        availability: limitedAvailability
      }
    })
  } catch (error) {
    console.error('Error fetching doctor availability:', error)
    return NextResponse.json(
      { error: 'Failed to fetch availability' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: doctorId } = await params
    const body = await request.json()
    const { date, startTime, endTime } = body

    // Validate required fields
    if (!date || !startTime || !endTime) {
      return NextResponse.json(
        { error: 'Date, startTime, and endTime are required' },
        { status: 400 }
      )
    }

    // Validate time format
    if (!ServerTimeSlotManager.isValidTimeFormat(startTime) || 
        !ServerTimeSlotManager.isValidTimeFormat(endTime)) {
      return NextResponse.json(
        { error: 'Invalid time format. Use HH:mm format' },
        { status: 400 }
      )
    }

    // Check if slot is available
    const isAvailable = await ServerTimeSlotManager.isSlotAvailable(
      doctorId,
      new Date(date),
      startTime,
      endTime
    )

    if (!isAvailable) {
      return NextResponse.json(
        { error: 'This time slot is not available' },
        { status: 409 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        isAvailable: true,
        date,
        startTime,
        endTime
      }
    })
  } catch (error) {
    console.error('Error checking slot availability:', error)
    return NextResponse.json(
      { error: 'Failed to check slot availability' },
      { status: 500 }
    )
  }
} 