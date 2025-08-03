import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Mock data for seeding
const mockDoctors = [
  {
    clerkUserId: 'user_2abc123',
    name: 'Dr. Sarah Johnson',
    email: 'sarah.johnson@clinic.com',
    phone: '+1-555-0101',
    specialty: 'Cardiology',
    experience: 15,
    rating: 4.8,
    consultationFee: 150,
    location: 'New York, NY',
    bio: 'Dr. Sarah Johnson is a board-certified cardiologist with over 15 years of experience in treating heart conditions. She specializes in preventive cardiology and has helped thousands of patients maintain heart health.',
    education: ['MD - Harvard Medical School', 'Residency - Johns Hopkins Hospital', 'Fellowship - Mayo Clinic'],
    languages: ['English', 'Spanish'],
    image: '/doctors/sarah-johnson.jpg',
    isActive: true,
    defaultSessionDuration: 30,
    maxPatientsPerDay: 20,
    advanceBookingDays: 30,
    slots: [
      {
        startDate: '2024-01-01',
        timeRanges: '[{"start": "09:00", "end": "12:00"}, {"start": "14:00", "end": "17:00"}]',
        daysOfWeek: [1, 2, 3, 4, 5],
        isRecurring: true,
        repeatUntil: '2024-12-31',
        frequency: 'weekly',
        timeZone: 'America/New_York'
      }
    ]
  },
  {
    clerkUserId: 'user_2def456',
    name: 'Dr. Michael Chen',
    email: 'michael.chen@clinic.com',
    phone: '+1-555-0102',
    specialty: 'Neurology',
    experience: 12,
    rating: 4.9,
    consultationFee: 180,
    location: 'Los Angeles, CA',
    bio: 'Dr. Michael Chen is a renowned neurologist specializing in movement disorders and neurodegenerative diseases. He has published over 50 research papers and is a member of the American Academy of Neurology.',
    education: ['MD - Stanford University', 'Residency - UCLA Medical Center', 'Fellowship - UCSF Medical Center'],
    languages: ['English', 'Mandarin'],
    image: '/doctors/michael-chen.jpg',
    isActive: true,
    defaultSessionDuration: 45,
    maxPatientsPerDay: 15,
    advanceBookingDays: 60,
    slots: [
      {
        startDate: '2024-01-01',
        timeRanges: '[{"start": "08:00", "end": "11:00"}, {"start": "13:00", "end": "16:00"}]',
        daysOfWeek: [1, 2, 3, 4],
        isRecurring: true,
        repeatUntil: '2024-12-31',
        frequency: 'weekly',
        timeZone: 'America/Los_Angeles'
      }
    ]
  },
  {
    clerkUserId: 'user_2ghi789',
    name: 'Dr. Emily Rodriguez',
    email: 'emily.rodriguez@clinic.com',
    phone: '+1-555-0103',
    specialty: 'Pediatrics',
    experience: 8,
    rating: 4.7,
    consultationFee: 120,
    location: 'Miami, FL',
    bio: 'Dr. Emily Rodriguez is a compassionate pediatrician who loves working with children and their families. She has a special interest in childhood development and preventive care.',
    education: ['MD - University of Miami', 'Residency - Miami Children\'s Hospital'],
    languages: ['English', 'Spanish', 'Portuguese'],
    image: '/doctors/emily-rodriguez.jpg',
    isActive: true,
    defaultSessionDuration: 30,
    maxPatientsPerDay: 25,
    advanceBookingDays: 30,
    slots: [
      {
        startDate: '2024-01-01',
        timeRanges: '[{"start": "09:00", "end": "12:00"}, {"start": "14:00", "end": "18:00"}]',
        daysOfWeek: [1, 2, 3, 4, 5],
        isRecurring: true,
        repeatUntil: '2024-12-31',
        frequency: 'weekly',
        timeZone: 'America/New_York'
      }
    ]
  }
]

async function seedDatabase() {
  try {
    console.log('Starting MySQL database seeding...')
    
    // Clear existing data
    await prisma.appointment.deleteMany()
    await prisma.doctorSlot.deleteMany()
    await prisma.doctor.deleteMany()
    await prisma.patient.deleteMany()
    
    console.log('Cleared existing data')
    
    // Insert doctors with their slots
    for (const doctorData of mockDoctors) {
      const { slots, ...doctorFields } = doctorData
      
      const doctor = await prisma.doctor.create({
        data: {
          ...doctorFields,
          education: doctorFields.education,
          languages: doctorFields.languages
        }
      })
      
      console.log(`Created doctor: ${doctor.name}`)
      
      // Create slots for this doctor
      if (slots && slots.length > 0) {
        await prisma.doctorSlot.createMany({
          data: slots.map(slot => ({
            doctorId: doctor.id,
            ...slot,
            daysOfWeek: slot.daysOfWeek
          }))
        })
        console.log(`Created ${slots.length} slots for ${doctor.name}`)
      }
    }
    
    console.log('Database seeded successfully!')
    console.log('Created doctors with their availability slots.')
    console.log('Patients and appointments should be created through the application.')
    
  } catch (error) {
    console.error('Error seeding database:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run seed if this file is executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('Seeding completed successfully')
      process.exit(0)
    })
    .catch((error) => {
      console.error('Seeding failed:', error)
      process.exit(1)
    })
}

export { seedDatabase } 