import { NextRequest, NextResponse } from 'next/server'
import { DatabaseService } from '@/lib/db/services/databaseService'
import { currentUser } from '@clerk/nextjs/server'

export async function GET() {
  try {
    const user = await currentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const doctor = await DatabaseService.getDoctorByClerkUserId(user.id)
    if (!doctor) {
      return NextResponse.json({ error: 'Doctor not found' }, { status: 404 })
    }

    // Parse timeRanges back from JSON string to objects in GET response
    const processedSlots = (doctor.slots || []).map(slot => {
      let parsedTimeRanges = []
      if (typeof slot.timeRanges === 'string') {
        try {
          parsedTimeRanges = JSON.parse(slot.timeRanges)
        } catch (error) {
          console.error('Error parsing timeRanges in GET:', error)
          parsedTimeRanges = []
        }
      } else {
        parsedTimeRanges = slot.timeRanges || []
      }
      
      return {
        ...slot,
        timeRanges: parsedTimeRanges
      }
    })

    // Return both old and new format for backward compatibility
    const normalizedAvailability = doctor.availability?.map(day => ({
      ...day,
      isAvailable: day.isAvailable !== undefined ? day.isAvailable : true
    })) || []

    return NextResponse.json({
      success: true,
      data: {
        availability: normalizedAvailability, // Keep for backward compatibility
        slots: processedSlots, // Parsed timeRanges from JSON string
        defaultSessionDuration: doctor.defaultSessionDuration,
        timezone: doctor.timezone,
        maxPatientsPerDay: doctor.maxPatientsPerDay,
        advanceBookingDays: doctor.advanceBookingDays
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

export async function PUT(request: NextRequest) {
  try {
    const user = await currentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    console.log('PUT /api/doctors/availability - Request body:', body)

    
    const {
      slots,
      defaultSessionDuration,
      timezone,
      maxPatientsPerDay,
      advanceBookingDays
    } = body

    // If slots are provided, validate them
    if (slots && Array.isArray(slots)) {
      for (const slot of slots) {
        const {
          id,
          startDate,
          timeRanges = [],
          daysOfWeek,
          isRecurring,
          frequency,
          repeatUntil
        } = slot;

        if (!id || !startDate || !timeRanges.length || !daysOfWeek ) {
          return NextResponse.json(
            { error: 'Slot must have id, startDate, timeRanges, daysOfWeek' },
            { status: 400 }
          )
        }
      
        if (isRecurring && daysOfWeek && daysOfWeek.length === 0) {
          return NextResponse.json(
            { error: 'Slot must have at least one day of week if it is recurring' },
            { status: 400 }
          )
        }
        for (const day of daysOfWeek) {
          if (day < 1 || day > 7) {
            return NextResponse.json(
              { error: 'Invalid day of week' },
              { status: 400 }
            )
          }
        }
        if (isRecurring && frequency && !['weekly', 'monthly'].includes(frequency)) {
          return NextResponse.json(
            { error: 'Frequency must be weekly or monthly' },
            { status: 400 }
          )
        }
      }
    }

    // Validate other fields
    if (defaultSessionDuration && (defaultSessionDuration < 15 || defaultSessionDuration > 120)) {
      return NextResponse.json(
        { error: 'Default session duration must be between 15 and 120 minutes' },
        { status: 400 }
      )
    }

    if (maxPatientsPerDay && (maxPatientsPerDay < 1 || maxPatientsPerDay > 50)) {
      return NextResponse.json(
        { error: 'Max patients per day must be between 1 and 50' },
        { status: 400 }
      )
    }

    if (advanceBookingDays && (advanceBookingDays < 1 || advanceBookingDays > 365)) {
      return NextResponse.json(
        { error: 'Advance booking days must be between 1 and 365' },
        { status: 400 }
      )
    }

    const updateData: Partial<IDoctor> = {
      updatedAt: new Date()
    }

    // Update with new slots format if provided
    if (slots !== undefined) {
      // Stringify timeRanges in each slot before saving
      const processedSlots = slots.map(slot => ({
        ...slot,
        timeRanges: JSON.stringify(slot.timeRanges || [])
      }))
      
      updateData.slots = processedSlots
      console.log('PUT /api/doctors/availability - Setting slots in updateData (with stringified timeRanges):', processedSlots)
    }
    
    console.log('PUT /api/doctors/availability - Final updateData:', updateData)

    // Update with old availability format if provided
    // if (availability !== undefined) {
    //   updateData.availability = normalizedAvailability
    // }

    if (defaultSessionDuration !== undefined) {
      updateData.defaultSessionDuration = defaultSessionDuration
    }
    if (timezone !== undefined) {
      updateData.timezone = timezone
    }
    if (maxPatientsPerDay !== undefined) {
      updateData.maxPatientsPerDay = maxPatientsPerDay
    }
    if (advanceBookingDays !== undefined) {
      updateData.advanceBookingDays = advanceBookingDays
    }

    const doctor = await DatabaseService.getDoctorByClerkUserId(user.id)
    if (!doctor) {
      return NextResponse.json({ error: 'Doctor not found' }, { status: 404 })
    }
    
    // Update using DatabaseService with proper schema
    const updatedDoctor = await DatabaseService.updateDoctor(doctor.id, updateData as Partial<IDoctor>)
    console.log('PUT /api/doctors/availability - Updated doctor:', updatedDoctor)
    
    if (!updatedDoctor) {
      return NextResponse.json({ error: 'Failed to update doctor' }, { status: 500 })
    }

    // Parse timeRanges back from JSON string to objects in response
    const processedSlots = (updatedDoctor?.slots || []).map(slot => {
      let parsedTimeRanges = []
      if (typeof slot.timeRanges === 'string') {
        try {
          parsedTimeRanges = JSON.parse(slot.timeRanges)
        } catch (error) {
          console.error('Error parsing timeRanges in PUT response:', error)
          parsedTimeRanges = []
        }
      } else {
        parsedTimeRanges = slot.timeRanges || []
      }
      
      return {
        ...slot,
        timeRanges: parsedTimeRanges
      }
    })

    const responseData = {
      slots: processedSlots,
      defaultSessionDuration: updatedDoctor?.defaultSessionDuration || 30,
      maxPatientsPerDay: updatedDoctor?.maxPatientsPerDay || 20,
      advanceBookingDays: updatedDoctor?.advanceBookingDays || 30,
    }
    
    console.log('PUT /api/doctors/availability - Response data:', responseData)

    return NextResponse.json({
      success: true,
      data: responseData
    })
  } catch (error) {
    console.error('Error updating doctor availability:', error)
    return NextResponse.json(
      { error: 'Failed to update availability' },
      { status: 500 }
    )
  }
} 