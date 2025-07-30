import { NextRequest, NextResponse } from 'next/server'
import { DatabaseService } from '@/lib/db/services/databaseService'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const specialty = searchParams.get('specialty')

    let doctors
    if (specialty) {
      doctors = await DatabaseService.getDoctorsBySpecialty(specialty)
    } else {
      doctors = await DatabaseService.getDoctors()
    }

    // Filter out doctors who have no availability configured
    // doctors = doctors.filter((doctor: IDoctor) => 
    //   doctor.slots && 
    //   doctor.slots.length > 0
    // )

    return NextResponse.json({
      success: true,
      data: doctors
    })
  } catch (error) {
    console.error('Error fetching doctors from database:', error)
      return NextResponse.json(
      { error: 'Failed to fetch doctors from database' },
        { status: 500 }
      )
  }
} 