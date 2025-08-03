import { MongoService } from '@/lib/db/mongoService'
// Global types are now available without imports

export interface TimeSlot {
  time: string
  isAvailable: boolean
}

export interface DaySchedule {
  date: string
  slots: TimeSlot[]
}

export interface DoctorAvailability {
  dayOfWeek: number // 1=Monday, 2=Tuesday, ..., 7=Sunday
  startTime: string
  endTime: string
  slotDuration: number
  isAvailable: boolean // whether this day is available
  breakTimes?: Array<{
    startTime: string
    endTime: string
  }>
}

export class ServerTimeSlotManager {
  /**
   * Generate time slots for a specific date based on doctor's availability
   */
  static generateTimeSlots(
    date: Date,
    availability: DoctorAvailability[],
    bookedAppointments: Appointment[] = []
  ): DaySchedule {
    // Convert JavaScript day (0=Sunday, 1=Monday) to our format (1=Monday, 2=Tuesday, etc.)
    const jsDay = date.getDay()
    const dayOfWeek = jsDay === 0 ? 7 : jsDay // Sunday becomes 7, Monday stays 1, etc.
    
    // Format date consistently to avoid timezone issues
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    const dateStr = `${year}-${month}-${day}`
    
    console.log(`Date: ${date.toDateString()}, JS Day: ${jsDay}, Converted Day: ${dayOfWeek}, Date String: ${dateStr}`)
    
    const dayAvailability = availability.find(avail => avail.dayOfWeek === dayOfWeek)
    
    if (!dayAvailability || !dayAvailability.isAvailable) {
      console.log(`No availability found for day ${dayOfWeek} or day is not available`)
      return {
        date: dateStr,
        slots: []
      }
    }

    console.log(`Found availability for day ${dayOfWeek}: ${dayAvailability.startTime}-${dayAvailability.endTime}`)

    const slots: TimeSlot[] = []
    const { startTime, endTime, slotDuration, breakTimes = [] } = dayAvailability
    
    // Convert times to minutes for easier calculation
    const startMinutes = this.timeToMinutes(startTime)
    const endMinutes = this.timeToMinutes(endTime)
    
    // Generate slots
    for (let currentMinutes = startMinutes; currentMinutes < endMinutes; currentMinutes += slotDuration) {
      const slotTime = this.minutesToTime(currentMinutes)
      const slotEndMinutes = currentMinutes + slotDuration
      
      // Check if slot is during a break
      const isDuringBreak = breakTimes.some(breakTime => {
        const breakStart = this.timeToMinutes(breakTime.startTime)
        const breakEnd = this.timeToMinutes(breakTime.endTime)
        // Check if slot overlaps with break time
        return currentMinutes < breakEnd && slotEndMinutes > breakStart
      })
      
      // Check if slot is booked
      const isBooked = bookedAppointments.some(appointment => {
        if (!appointment.startTime || !appointment.endTime) return false
        
        const appointmentStart = this.timeToMinutes(appointment.startTime)
        const appointmentEnd = this.timeToMinutes(appointment.endTime)
        
        // Check if slot overlaps with appointment time
        return currentMinutes < appointmentEnd && slotEndMinutes > appointmentStart
      })
      
      slots.push({
        time: slotTime,
        isAvailable: !isDuringBreak && !isBooked
      })
    }
    
    console.log(`Generated ${slots.length} slots, ${slots.filter(s => s.isAvailable).length} available`)
    
    return {
      date: dateStr,
      slots
    }
  }

  /**
   * Generate availability for the next N days
   */
  static async generateAvailabilityForDays(
    doctorId: string,
    numberOfDays: number = 14
  ): Promise<DaySchedule[]> {
    try {
      console.log(`Generating availability for doctor ${doctorId} for ${numberOfDays} days`)
      
      // Get doctor's availability settings
      const doctor = await MongoService.getDoctorById(doctorId)
      if (!doctor || !doctor.availability) {
        console.log(`Doctor not found or no availability: ${doctorId}`)
        return []
      }

      console.log(`Doctor availability:`, doctor.availability)

      // Check if doctor has set an available until date
      const today = new Date()
      today.setHours(0, 0, 0, 0) // Reset time to start of day
      
      if (doctor.availableUntil) {
        const availableUntilDate = new Date(doctor.availableUntil)
        availableUntilDate.setHours(0, 0, 0, 0)
        
        if (today > availableUntilDate) {
          console.log(`Doctor is no longer available after ${doctor.availableUntil}`)
          return []
        }
        
        // Calculate how many days we can show (up to available until date)
        const daysUntilUnavailable = Math.ceil((availableUntilDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        numberOfDays = Math.min(numberOfDays, daysUntilUnavailable)
        console.log(`Limited to ${numberOfDays} days due to available until date: ${doctor.availableUntil}`)
      }

      const availability: DaySchedule[] = []
      
      for (let i = 0; i < numberOfDays; i++) {
        // Create date consistently in local timezone to avoid timezone issues
        const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
        
        console.log(`Processing date: ${date.toDateString()}`)
        
        // Check if this date is beyond the available until date
        if (doctor.availableUntil) {
          const availableUntilDate = new Date(doctor.availableUntil)
          availableUntilDate.setHours(0, 0, 0, 0)
          
          if (date > availableUntilDate) {
            console.log(`Skipping date ${date.toDateString()} - beyond available until date`)
            continue
          }
        }
        
        // Get appointments for this specific date with proper filtering
        const dayAppointments = await MongoService.getAppointmentsByDoctorAndDate(doctorId, date)
        console.log(`Found ${dayAppointments.length} appointments for ${date.toDateString()}`)
        
        const daySchedule = this.generateTimeSlots(
          date,
          doctor.availability,
          dayAppointments
        )
        
        if (daySchedule.slots.length > 0) {
          availability.push(daySchedule)
        }
      }
      
      console.log(`Generated availability for ${availability.length} days`)
      return availability
    } catch (error) {
      console.error('Error generating availability:', error)
      return []
    }
  }

  /**
   * Check if a specific time slot is available
   */
  static async isSlotAvailable(
    doctorId: string,
    date: Date,
    startTime: string,
    endTime: string
  ): Promise<boolean> {
    try {
      // Check for conflicts using the existing method
      const hasConflict = await MongoService.checkAppointmentConflict(
        doctorId,
        date,
        startTime,
        endTime
      )
      
      return !hasConflict
    } catch (error) {
      console.error('Error checking slot availability:', error)
      return false
    }
  }

  /**
   * Get the next available slot for a doctor
   */
  static async getNextAvailableSlot(
    doctorId: string
  ): Promise<{ date: string; time: string } | null> {
    try {
      const availability = await this.generateAvailabilityForDays(doctorId, 30)
      
      for (const day of availability) {
        const availableSlot = day.slots.find(slot => slot.isAvailable)
        if (availableSlot) {
          return {
            date: day.date,
            time: availableSlot.time
          }
        }
      }
      
      return null
    } catch (error) {
      console.error('Error getting next available slot:', error)
      return null
    }
  }

  /**
   * Convert time string (HH:mm) to minutes
   */
  private static timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
  }

  /**
   * Convert minutes to time string (HH:mm)
   */
  private static minutesToTime(minutes: number): string {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`
  }

  /**
   * Calculate end time based on start time and duration
   */
  static calculateEndTime(startTime: string, durationMinutes: number = 30): string {
    const startMinutes = this.timeToMinutes(startTime)
    const endMinutes = startMinutes + durationMinutes
    return this.minutesToTime(endMinutes)
  }

  /**
   * Validate time format (HH:mm)
   */
  static isValidTimeFormat(time: string): boolean {
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
    return timeRegex.test(time)
  }

  /**
   * Check if time is within business hours
   */
  static isWithinBusinessHours(time: string): boolean {
    const minutes = this.timeToMinutes(time)
    const businessStart = 8 * 60 // 8:00 AM
    const businessEnd = 18 * 60 // 6:00 PM
    return minutes >= businessStart && minutes <= businessEnd
  }
} 