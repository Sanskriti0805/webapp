import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function removeColumnsManual() {
  try {
    console.log('Manually removing redundant columns...')
    
    // Remove columns one by one with proper SQL syntax
    const columnsToRemove = [
      'endDate',
      'timeZone', 
      'createdAt',
      'updatedAt'
    ]
    
    for (const column of columnsToRemove) {
      try {
        console.log(`Removing column: ${column}`)
        await prisma.$executeRawUnsafe(`ALTER TABLE doctor_slots DROP COLUMN ${column}`)
        console.log(`Successfully removed column: ${column}`)
      } catch (error) {
        console.log(`Column ${column} doesn't exist or already removed:`, error)
      }
    }
    
    console.log('Column removal completed!')
    
  } catch (error) {
    console.error('Error during column removal:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the removal
removeColumnsManual() 