import { DatabaseService } from '../src/lib/db/services/databaseService'
import { RRuleSlotManager } from '../src/lib/utils/rruleSlots'

async function testAvailabilityGeneration() {
  try {
    console.log('Testing availability generation with simplified schema...')
    
    const doctorId = 'cmdq8pk800002jfebs8z6rns7'
    
    // Get doctor
    const doctor = await DatabaseService.getDoctorById(doctorId)
    
    if (!doctor || !doctor.slots || doctor.slots.length === 0) {
      console.log('No doctor or slots found')
      return
    }
    
    console.log('Testing availability generation...')
    
    // Generate availability using RRULE
    const availability: Array<{ date: string; slots: Array<{ time: string }> }> = []
    
    for (const slot of doctor.slots) {
      console.log('Processing slot:', slot.id)
      
      // Get time ranges (already parsed)
      const timeRanges = slot.timeRanges
      console.log('Time ranges:', timeRanges)
      
      // Check if slot has RRULE (using type assertion for testing)
      const slotWithRrule = slot as any
      if (timeRanges.length > 0 && slotWithRrule.rrule) {
        console.log('Generating slots with RRULE:', slotWithRrule.rrule)
        
        // Generate slots using RRULE
        const slotAvailability = await RRuleSlotManager.generateAvailabilitySlots(
          timeRanges,
          slotWithRrule.rrule,
          14, // maxDays
          30, // sessionDuration
          doctorId
        )
        
        console.log('Generated availability for slot:', slotAvailability.length, 'days')
        
        // Merge with existing availability (avoid duplicates)
        slotAvailability.forEach(slotData => {
          const existingIndex = availability.findIndex(a => a.date === slotData.date)
          if (existingIndex >= 0) {
            // Merge slots for the same date
            const existingSlots = availability[existingIndex].slots
            slotData.slots.forEach(newSlot => {
              if (!existingSlots.find(s => s.time === newSlot.time)) {
                existingSlots.push(newSlot)
              }
            })
            // Sort slots by time
            existingSlots.sort((a, b) => a.time.localeCompare(b.time))
          } else {
            availability.push(slotData)
          }
        })
      }
    }
    
    // Sort availability by date
    availability.sort((a, b) => a.date.localeCompare(b.date))
    
    console.log('Final availability:', availability.length, 'days')
    if (availability.length > 0) {
      console.log('First day:', availability[0])
    }
    
  } catch (error) {
    console.error('Error testing availability generation:', error)
  }
}

// Run the test
testAvailabilityGeneration() 