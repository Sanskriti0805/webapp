import { DatabaseService } from '../src/lib/db/services/databaseService'

async function testDoctorAPI() {
  try {
    console.log('Testing doctor API with simplified schema...')
    
    const doctorId = 'cmdq8pk800002jfebs8z6rns7'
    
    // Test getting doctor by ID
    const doctor = await DatabaseService.getDoctorById(doctorId)
    
    if (!doctor) {
      console.log('Doctor not found')
      return
    }
    
    console.log('Doctor found:', {
      id: doctor.id,
      name: doctor.name,
      slotsCount: doctor.slots?.length || 0
    })
    
    if (doctor.slots && doctor.slots.length > 0) {
      const slot = doctor.slots[0] as any
      console.log('First slot:', {
        id: slot.id,
        startDate: slot.startDate,
        timeRanges: slot.timeRanges,
        rrule: slot.rrule
      })
    }
    
  } catch (error) {
    console.error('Error testing doctor API:', error)
  }
}

// Run the test
testDoctorAPI() 