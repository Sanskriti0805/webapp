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
    const days = parseInt(searchParams.get('days') || '14')

    // Validate doctor exists
    const doctor = await MongoService.getDoctorById(doctorId)
    if (!doctor) {
      return NextResponse.json(
        { error: 'Doctor not found' },
        { status: 404 }
      )
    }

    // Generate availability using server-side manager
    const availability = await ServerTimeSlotManager.generateAvailabilityForDays(
      doctorId,
      Math.min(days, 30) // Limit to 30 days max
    )

    return NextResponse.json({
      success: true,
      data: {
        doctorId,
        doctorName: doctor.name,
        availability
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