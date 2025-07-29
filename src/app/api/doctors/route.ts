import { NextRequest, NextResponse } from 'next/server'
import { MongoService } from '@/lib/db/mongoService'
import { MockDatabase } from '@/lib/db/mockData'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const specialty = searchParams.get('specialty')

    let doctors
    if (specialty) {
      doctors = await MongoService.getDoctorsBySpecialty(specialty)
    } else {
      doctors = await MongoService.getDoctors()
    }

    // Filter out doctors who have no availability configured
    doctors = doctors.filter(doctor => 
      doctor.availability && 
      doctor.availability.length > 0 && 
      doctor.availability.some(day => day.isAvailable)
    )

    return NextResponse.json({
      success: true,
      data: doctors
    })
  } catch (error) {
    console.error('Error fetching doctors from MongoDB:', error)
    
    // Fallback to mock data if MongoDB is not available
    try {
      console.log('Falling back to mock data...')
      const { searchParams } = new URL(request.url)
      const specialty = searchParams.get('specialty')

      let doctors
      if (specialty) {
        doctors = MockDatabase.getDoctorsBySpecialty(specialty)
      } else {
        doctors = MockDatabase.getDoctors()
      }

      // Filter out doctors who have no availability configured
      doctors = doctors.filter(doctor => 
        doctor.availability && 
        doctor.availability.length > 0 && 
        doctor.availability.some(day => day.isAvailable)
      )

      return NextResponse.json({
        success: true,
        data: doctors,
        note: 'Using mock data (MongoDB not available)'
      })
    } catch (fallbackError) {
      console.error('Error with fallback to mock data:', fallbackError)
      return NextResponse.json(
        { error: 'Failed to fetch doctors from both MongoDB and mock data' },
        { status: 500 }
      )
    }
  }
} 