import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkCurrentSchema() {
  try {
    console.log('Checking current doctor_slots table schema...')
    
    // Get table structure
    const tableInfo = await prisma.$queryRaw`
      DESCRIBE doctor_slots
    `
    
    console.log('Current columns in doctor_slots table:')
    console.table(tableInfo)
    
    // Check if there's any data
    const slotCount = await prisma.doctorSlot.count()
    console.log(`\nTotal slots in database: ${slotCount}`)
    
    if (slotCount > 0) {
      const sampleSlot = await prisma.doctorSlot.findFirst()
      console.log('\nSample slot data:')
      console.log(JSON.stringify(sampleSlot, null, 2))
    }
    
  } catch (error) {
    console.error('Error checking schema:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the check
checkCurrentSchema() 