import { DatabaseService } from '../src/lib/db/services/databaseService'

async function debugRRule() {
  try {
    console.log('Debugging RRULE string...')
    
    const doctorId = 'cmdq8pk800002jfebs8z6rns7'
    const doctor = await DatabaseService.getDoctorById(doctorId)
    
    if (doctor?.slots?.[0]) {
      const slot = doctor.slots[0] as any
      console.log('RRULE string:', JSON.stringify(slot.rrule))
      console.log('RRULE length:', slot.rrule.length)
      console.log('RRULE bytes:', Buffer.from(slot.rrule).toString('hex'))
      
      // Test regex
      const dtstartMatch = slot.rrule.match(/DTSTART[^:]*:([^\r\n]+)/)
      console.log('Regex match:', dtstartMatch)
      
      if (dtstartMatch) {
        console.log('Start date string:', dtstartMatch[1])
      }
    }
    
  } catch (error) {
    console.error('Error debugging RRULE:', error)
  }
}

debugRRule() 