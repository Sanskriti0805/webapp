import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function addRruleColumn() {
  try {
    console.log('Adding rrule column to doctor_slots table...')
    
    // Add the rrule column
    await prisma.$executeRaw`
      ALTER TABLE doctor_slots 
      ADD COLUMN rrule TEXT DEFAULT ''
    `
    
    console.log('Added rrule column successfully!')
    
    // Now convert existing data
    console.log('Converting existing data to RRULE format...')
    
    const existingSlots = await prisma.$queryRaw`
      SELECT id, doctorId, startDate, timeRanges, daysOfWeek, isRecurring, repeatUntil, frequency, timeZone
      FROM doctor_slots
    `
    
    for (const slot of existingSlots as any[]) {
      try {
        const startDate = new Date(slot.startDate)
        const timeRanges = typeof slot.timeRanges === 'string' ? JSON.parse(slot.timeRanges || '[]') : slot.timeRanges || []
        const daysOfWeek = typeof slot.daysOfWeek === 'string' ? JSON.parse(slot.daysOfWeek || '[]') : slot.daysOfWeek || []
        const isRecurring = slot.isRecurring === 1 || slot.isRecurring === true
        const repeatUntil = slot.repeatUntil ? new Date(slot.repeatUntil) : undefined
        const frequency = slot.frequency || 'weekly'
        
        // Create simple RRULE for weekly recurrence
        let rruleString = ''
        if (isRecurring && daysOfWeek.length > 0) {
          const weekdays = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
          const byday = daysOfWeek.map((day: number) => weekdays[day - 1]).join(',')
          rruleString = `DTSTART:${startDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z\nRRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=${byday}`
          
          if (repeatUntil) {
            rruleString += `;UNTIL=${repeatUntil.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`
          }
        } else {
          // Single occurrence
          const dayOfWeek = startDate.getDay() === 0 ? 7 : startDate.getDay()
          const weekdays = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
          rruleString = `DTSTART:${startDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z\nRRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=${weekdays[dayOfWeek - 1]}`
        }
        
        console.log(`Converting slot ${slot.id}:`, { rruleString })
        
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
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
addRruleColumn() 