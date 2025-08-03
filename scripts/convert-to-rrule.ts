import { PrismaClient } from '@prisma/client'
import { RRuleSlotManager } from '../src/lib/utils/rruleSlots'

const prisma = new PrismaClient()

async function convertToRRule() {
  try {
    console.log('Converting existing doctor slots to RRULE format...')
    
    // Get all existing doctor slots
    const existingSlots = await prisma.$queryRaw`
      SELECT id, doctorId, startDate, timeRanges, daysOfWeek, isRecurring, repeatUntil, frequency, timeZone
      FROM doctor_slots
    `
    
    console.log('Found existing slots:', existingSlots)
    
    for (const slot of existingSlots as any[]) {
      try {
        // Parse existing data
        const startDate = new Date(slot.startDate)
        const timeRanges = typeof slot.timeRanges === 'string' ? JSON.parse(slot.timeRanges || '[]') : slot.timeRanges || []
        const daysOfWeek = typeof slot.daysOfWeek === 'string' ? JSON.parse(slot.daysOfWeek || '[]') : slot.daysOfWeek || []
        const isRecurring = slot.isRecurring === 1 || slot.isRecurring === true
        const repeatUntil = slot.repeatUntil ? new Date(slot.repeatUntil) : undefined
        const frequency = slot.frequency || 'weekly'
        
        // Create RRULE string
        let rruleString = ''
        
        if (isRecurring && daysOfWeek.length > 0) {
          rruleString = RRuleSlotManager.createRRuleString({
            startDate,
            endDate: repeatUntil,
            daysOfWeek,
            frequency: frequency as 'daily' | 'weekly' | 'monthly' | 'yearly'
          })
        } else {
          // For non-recurring slots, create a simple RRULE for just the start date
          rruleString = RRuleSlotManager.createRRuleString({
            startDate,
            daysOfWeek: [startDate.getDay() === 0 ? 7 : startDate.getDay()],
            frequency: 'weekly'
          })
        }
        
        console.log(`Converting slot ${slot.id}:`, {
          startDate,
          timeRanges,
          daysOfWeek,
          rruleString
        })
        
        // Update the slot with RRULE
        await prisma.$executeRaw`
          UPDATE doctor_slots 
          SET rrule = ${rruleString}
          WHERE id = ${slot.id}
        `
        
      } catch (error) {
        console.error(`Error converting slot ${slot.id}:`, error)
      }
    }
    
    console.log('Conversion completed!')
    
  } catch (error) {
    console.error('Error during conversion:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the conversion
convertToRRule() 