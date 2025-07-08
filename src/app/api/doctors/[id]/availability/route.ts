import { NextRequest, NextResponse } from 'next/server'
import { MongoService } from '@/lib/db/mongoService'
import { MockDatabase } from '@/lib/db/mockData'
import { generateTimeSlots } from '@/lib/utils/timeSlots'
import { Doctor } from '@/lib/db/schema'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const daysAhead = parseInt(searchParams.get('daysAhead') || '14')

    const { id } = await params
    
    // Try MongoDB first, fallback to mock data
    let doctor: Doctor | null
    try {
      doctor = await MongoService.getDoctorById(id) as Doctor | null
    } catch {
      console.log('MongoDB failed, falling back to mock data...')
      doctor = MockDatabase.getDoctorById(id) as Doctor | null
    }

    if (!doctor) {
      return NextResponse.json(
        { error: 'Doctor not found' },
        { status: 404 }
      )
    }

    const date = startDate ? new Date(startDate) : new Date()
    const availability = await generateTimeSlots(doctor, date, daysAhead)

    return NextResponse.json({
      success: true,
      data: {
        doctor: {
          id: doctor.id,
          name: doctor.name,
          specialty: doctor.specialty,
          consultationFee: doctor.consultationFee,
          location: doctor.location
        },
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