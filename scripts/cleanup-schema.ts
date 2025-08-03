import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function cleanupSchema() {
  try {
    console.log('Cleaning up doctor_slots table schema...')
    
    // Remove unnecessary columns that are now handled by RRULE
    const columnsToRemove = [
      'daysOfWeek',
      'isRecurring', 
      'repeatUntil',
      'frequency'
    ]
    
    for (const column of columnsToRemove) {
      try {
        console.log(`Removing column: ${column}`)
        await prisma.$executeRaw`ALTER TABLE doctor_slots DROP COLUMN ${column}`
        console.log(`Successfully removed column: ${column}`)
      } catch (error) {
        console.log(`Column ${column} doesn't exist or already removed:`, error)
      }
    }
    
    // Add endDate column if it doesn't exist
    try {
      console.log('Adding endDate column...')
      await prisma.$executeRaw`ALTER TABLE doctor_slots ADD COLUMN endDate DATETIME(3) NULL`
      console.log('Successfully added endDate column')
    } catch (error) {
      console.log('endDate column already exists or error:', error)
    }
    
    console.log('Schema cleanup completed!')
    
  } catch (error) {
    console.error('Error during cleanup:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the cleanup
cleanupSchema() 