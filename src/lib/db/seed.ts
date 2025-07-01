import dbConnect from './mongodb'
import Doctor from './models/Doctor'

export async function seedDatabase() {
  try {
    await dbConnect()
    
    // Clear existing doctors only
    await Doctor.deleteMany({})
    
    console.log('Cleared existing doctors')
    
    // Import mock doctors data
    const { mockDoctors } = await import('./mockData')
    
    // Insert doctors (let MongoDB generate _id)
    const doctors = await Doctor.insertMany(mockDoctors.map(doc => ({
      ...doc,
      // Remove the id field and let MongoDB generate _id
      id: undefined
    })))
    console.log(`Inserted ${doctors.length} doctors`)
    
    console.log('Database seeded successfully!')
    console.log('Only doctors were seeded. Patients and appointments should be created through the application.')
    
  } catch (error) {
    console.error('Error seeding database:', error)
    throw error
  }
}

// Run seed if this file is executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error)
      process.exit(1)
    })
} 