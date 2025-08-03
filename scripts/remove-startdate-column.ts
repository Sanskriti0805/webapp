import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function removeStartDateColumn() {
  try {
    console.log('Removing redundant startDate column...')
    
    // Remove the startDate column
    await prisma.$executeRawUnsafe(`ALTER TABLE doctor_slots DROP COLUMN startDate`)
    console.log('Successfully removed startDate column')
    
    console.log('Schema cleanup completed!')
    
  } catch (error) {
    console.error('Error during cleanup:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the cleanup
removeStartDateColumn() 