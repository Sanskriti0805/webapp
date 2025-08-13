import { PrismaClient } from '@prisma/client'
import { RRuleSlotManager } from '../src/lib/utils/rruleSlots'

const prisma = new PrismaClient()

async function testRRule() {
  try {
    console.log('Testing RRULE system...')
    
    // Get the doctor slot from database
    const slot = await prisma.doctorSlot.findFirst({
      where: { doctorId: 'cmdq8pk800002jfebs8z6rns7' }
    })
    
    if (!slot) {
      console.log('No slot found')
      return
    }
    
    console.log('Found slot:', {
      id: slot.id,
      startDate: (slot as any).startDate,
      endDate: (slot as any).endDate,
      timeRanges: slot.timeRanges,
      rrule: slot.rrule,
      timeZone: (slot as any).timeZone
    })
    
    // Parse time ranges
    const timeRanges = RRuleSlotManager.parseTimeRanges(slot.timeRanges)
    console.log('Parsed time ranges:', timeRanges)
    
    // Generate availability slots
    const availability = await RRuleSlotManager.generateAvailabilitySlots(
      timeRanges,
      slot.rrule,
      14, // maxDays
      30, // sessionDuration
      'cmdq8pk800002jfebs8z6rns7' // doctorId
    )
    
    console.log('Generated availability:', availability)
    
  } catch (error) {
    console.error('Error testing RRULE:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the test
testRRule() 