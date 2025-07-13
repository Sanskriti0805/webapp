import { MongoService } from '../src/lib/db/mongoService'
import { ServerTimeSlotManager } from '../src/lib/utils/serverTimeSlots'

async function testAvailability() {
  try {
    console.log('Testing availability system...')
    
    // Test 1: Get a doctor
    const doctors = await MongoService.getDoctors()
    if (doctors.length === 0) {
      console.log('No doctors found')
      return
    }
    
    const doctor = doctors[0]
    console.log(`Testing with doctor: ${doctor.name} (${doctor.id})`)
    console.log('Doctor availability:', doctor.availability)
    
    // Test 2: Generate availability for next 7 days
    const availability = await ServerTimeSlotManager.generateAvailabilityForDays(doctor.id, 7)
    console.log(`Generated availability for ${availability.length} days`)
    
    // Test 3: Check specific slots
    for (const day of availability.slice(0, 3)) {
      console.log(`\nDate: ${day.date}`)
      console.log(`Total slots: ${day.slots.length}`)
      console.log(`Available slots: ${day.slots.filter(s => s.isAvailable).length}`)
      
      const availableSlots = day.slots.filter(s => s.isAvailable).slice(0, 5)
      console.log('First 5 available slots:', availableSlots.map(s => s.time))
    }
    
    // Test 4: Check if a specific slot is available
    if (availability.length > 0) {
      const firstDay = availability[0]
      const firstAvailableSlot = firstDay.slots.find(s => s.isAvailable)
      
      if (firstAvailableSlot) {
        const testDate = new Date(firstDay.date)
        const isAvailable = await ServerTimeSlotManager.isSlotAvailable(
          doctor.id,
          testDate,
          firstAvailableSlot.time,
          ServerTimeSlotManager.calculateEndTime(firstAvailableSlot.time)
        )
        
        console.log(`\nTesting slot ${firstAvailableSlot.time} on ${firstDay.date}: ${isAvailable ? 'Available' : 'Not available'}`)
      }
    }
    
  } catch (error) {
    console.error('Test failed:', error)
  }
}

// Run the test
testAvailability() 