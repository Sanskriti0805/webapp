import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function removeRedundantColumns() {
  try {
    console.log('Removing redundant columns from doctor_slots table...')
    
    // First, update existing RRULE to include timezone and end date information
    const existingSlots = await prisma.doctorSlot.findMany()
    
    for (const slot of existingSlots) {
      try {
        let updatedRrule = slot.rrule
        
        // Add timezone to RRULE if it exists
        if (slot.timeZone && slot.timeZone !== 'UTC') {
          // Replace DTSTART with TZID version
          updatedRrule = updatedRrule.replace(
            'DTSTART:20250731T000000Z',
            `DTSTART;TZID=${slot.timeZone}:20250731T000000`
          )
        }
        
        // Add end date to RRULE if it exists
        if (slot.endDate) {
          const endDateStr = slot.endDate.toISOString().replace(/[-:]/g, '').split('.')[0]
          if (slot.timeZone && slot.timeZone !== 'UTC') {
            updatedRrule = updatedRrule.replace(
              'BYDAY=MO,TU,WE,TH,FR,SA,SU',
              `BYDAY=MO,TU,WE,TH,FR,SA,SU;UNTIL=${endDateStr}`
            )
          } else {
            updatedRrule = updatedRrule.replace(
              'BYDAY=MO,TU,WE,TH,FR,SA,SU',
              `BYDAY=MO,TU,WE,TH,FR,SA,SU;UNTIL=${endDateStr}Z`
            )
          }
        }
        
        console.log(`Updating slot ${slot.id}:`, { oldRrule: slot.rrule, newRrule: updatedRrule })
        
        // Update the slot with enhanced RRULE
        await prisma.doctorSlot.update({
          where: { id: slot.id },
          data: { rrule: updatedRrule }
        })
        
      } catch (error) {
        console.error(`Error updating slot ${slot.id}:`, error)
      }
    }
    
    // Now remove redundant columns
    const columnsToRemove = ['endDate', 'timeZone', 'createdAt', 'updatedAt']
    
    for (const column of columnsToRemove) {
      try {
        console.log(`Removing column: ${column}`)
        await prisma.$executeRaw`ALTER TABLE doctor_slots DROP COLUMN ${column}`
        console.log(`Successfully removed column: ${column}`)
      } catch (error) {
        console.log(`Column ${column} doesn't exist or already removed:`, error)
      }
    }
    
    console.log('Schema cleanup completed!')
    
  } catch (error) {
    console.error('Error during cleanup:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the cleanup
removeRedundantColumns() 