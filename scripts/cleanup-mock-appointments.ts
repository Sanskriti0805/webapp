import { MongoService } from '../src/lib/db/mongoService'
import { Types } from 'mongoose'

interface Appointment {
  id: string
  patientId: string
  doctorId: string
  date: Date
  startTime: string
  endTime: string
  status: string
  type: string
  reason: string
  paymentStatus: string
  paymentAmount: number
}

async function cleanupMockAppointments() {
  try {
    console.log('Starting cleanup of mock appointments...')
    
    // Get all appointments
    const allAppointments = await MongoService.getAllAppointments() as Appointment[]
    console.log(`Found ${allAppointments.length} total appointments`)
    
    // Filter out appointments with invalid patient IDs
    const invalidAppointments = allAppointments.filter((apt: Appointment) => {
      return !apt.patientId || !Types.ObjectId.isValid(apt.patientId)
    })
    
    console.log(`Found ${invalidAppointments.length} appointments with invalid patient IDs`)
    
    if (invalidAppointments.length > 0) {
      console.log('Invalid appointments to be removed:')
      invalidAppointments.forEach((apt: Appointment) => {
        console.log(`- Appointment ${apt.id}: patientId = "${apt.patientId}"`)
      })
      
      // Remove invalid appointments
      for (const appointment of invalidAppointments) {
        await MongoService.deleteAppointment(appointment.id)
        console.log(`Removed appointment ${appointment.id}`)
      }
      
      console.log('Cleanup completed successfully!')
    } else {
      console.log('No invalid appointments found. Database is clean.')
    }
    
  } catch (error) {
    console.error('Error during cleanup:', error)
  } finally {
    process.exit(0)
  }
}

cleanupMockAppointments() 