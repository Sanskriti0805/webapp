import { RRule } from 'rrule'
import { DatabaseService } from '../db/services/databaseService'

export interface TimeRange {
  startTime: string
  endTime: string
}

export interface AvailabilitySlot {
  date: string
  slots: Array<{
    time: string
    isAvailable: boolean
  }>
}

export class RRuleSlotManager {
  /**
   * Generate availability slots based on RRULE and time ranges
   */
  static async generateAvailabilitySlots(
    timeRanges: TimeRange[],
    rruleString: string,
    maxDays: number = 14,
    sessionDuration: number = 30,
    doctorId: string
  ): Promise<AvailabilitySlot[]> {
    try {
      // Validate inputs
      if (!rruleString || !timeRanges || timeRanges.length === 0) {
        console.log('Invalid inputs:', { rruleString, timeRanges })
        return []
      }
      
      // Clean up RRULE string - remove timezone info for parsing
      let cleanRruleString = rruleString
      
      // Extract start date from DTSTART
      const dtstartMatch = rruleString.match(/DTSTART[^:]*:([^\r\n]+)/)
      if (dtstartMatch) {
        const startDateStr = dtstartMatch[1]
        // Parse the date properly (format: YYYYMMDDTHHMMSS)
        const year = startDateStr.substring(0, 4)
        const month = startDateStr.substring(4, 6)
        const day = startDateStr.substring(6, 8)
        const hour = startDateStr.substring(9, 11)
        const minute = startDateStr.substring(11, 13)
        const second = startDateStr.substring(13, 15)
        
        const startDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), parseInt(hour), parseInt(minute), parseInt(second))
        cleanRruleString = `DTSTART:${startDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z\n${rruleString.split('\n')[1]}`
      }
      
      // Parse RRULE
      const rrule = RRule.fromString(cleanRruleString)
      
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Set to start of day
      
      // Get occurrence dates from RRULE
      console.log('RRULE object:', rrule.toString())
      console.log('Search range:', {
        start: today.toISOString(),
        end: new Date(Date.now() + maxDays * 24 * 60 * 60 * 1000).toISOString()
      })
      
      const occurrenceDates = rrule.between(
        today,
        new Date(Date.now() + maxDays * 24 * 60 * 60 * 1000), // End after maxDays
        true // Include start date
      )

      const appointments = await DatabaseService.getAppointments({ doctorId });
      const appointmentsMap = new Map();
      appointments.forEach(appointment => {
        const dateStr = appointment.date.toLocaleDateString('en-CA');
        const appointmentKey = `${dateStr}-${appointment.startTime}-${appointment.endTime}`;
        appointmentsMap.set(appointmentKey, appointment);
      });

      const availability: AvailabilitySlot[] = []

      occurrenceDates.forEach(date => {
        // Use local date string to avoid timezone conversion issues
        const dateStr = date.toLocaleDateString('en-CA') // YYYY-MM-DD format
        console.log('RRule occurrence date:', date)
        console.log('RRule occurrence date.toISOString():', date.toISOString())
        console.log('RRule occurrence dateStr:', dateStr)
        
        const isToday = dateStr === today.toLocaleDateString('en-CA')
        const now = new Date()
        const currentTimeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
        
        if (isToday) {
          console.log(`Filtering past slots for today. Current time: ${currentTimeStr}`)
        }
        
        // Generate time slots for this date
        const slots: Array<{ time: string; isAvailable: boolean }> = []
        
        timeRanges.forEach(range => {
          const startTime = range.startTime
          const endTime = range.endTime
          
          // Generate slots based on session duration
          let currentTime = startTime
          while (currentTime < endTime) {
            // Check if we have enough time for a complete slot
            const [currentHours, currentMinutes] = currentTime.split(':').map(Number)
            const currentTotalMinutes = currentHours * 60 + currentMinutes
            
            const [endHours, endMinutes] = endTime.split(':').map(Number)
            const endTotalMinutes = endHours * 60 + endMinutes
            // Add session duration minutes
            const nextMinutes = currentMinutes + sessionDuration
            const nextHours = currentHours + Math.floor(nextMinutes / 60)
            const finalMinutes = nextMinutes % 60;
            const newCurrentTime = `${nextHours.toString().padStart(2, '0')}:${finalMinutes.toString().padStart(2, '0')}`;  
            
            // Only create slot if we have enough time for a complete session
            if (endTotalMinutes - currentTotalMinutes >= sessionDuration) {
              if (isToday && currentTime <= currentTimeStr) {
                console.log(`Skipping past slot: ${currentTime} (current time: ${currentTimeStr})`)
                currentTime = newCurrentTime;
                continue;
              }
              
              const appointmentKey = `${dateStr}-${currentTime}-${newCurrentTime}`;              
              slots.push({
                time: currentTime,
                isAvailable: appointmentsMap.has(appointmentKey) ? false : true,
              })
            }
            
          
            currentTime = newCurrentTime;
          }
        })

        if (slots.length > 0) {
          availability.push({
            date: dateStr,
            slots
          })
        }
      })

      return availability
    } catch (error) {
      console.error('Error generating availability slots from RRULE:', error)
      return []
    }
  }

  /**
   * Create RRULE string from configuration
   */
  static createRRuleString(config: {
    startDate: Date
    endDate?: Date
    daysOfWeek: number[]
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'
    interval?: number
  }): string {
    const { startDate, endDate, daysOfWeek, frequency, interval = 1 } = config;
    const rrule = new RRule({
      freq: frequency === 'daily' ? RRule.DAILY :
            frequency === 'weekly' ? RRule.WEEKLY :
            frequency === 'monthly' ? RRule.MONTHLY :
            RRule.YEARLY,
      dtstart: startDate,
      until: endDate,
      interval,
      byweekday: daysOfWeek.map(day => {
        // Convert 1-7 (Monday-Sunday) to RRule weekday constants
        const weekdays = [
          RRule.MO, // 1 = Monday
          RRule.TU, // 2 = Tuesday
          RRule.WE, // 3 = Wednesday
          RRule.TH, // 4 = Thursday
          RRule.FR, // 5 = Friday
          RRule.SA, // 6 = Saturday
          RRule.SU  // 7 = Sunday
        ]
        return weekdays[day - 1]
      })
    })

    const rruleString = rrule.toString()
    console.log('Generated RRULE string:', rruleString)
    return rruleString
  }

  /**
   * Parse time ranges from JSON string
   */
  static parseTimeRanges(timeRangesStr: string): TimeRange[] {
    try {
      return typeof timeRangesStr === 'string' 
        ? JSON.parse(timeRangesStr) 
        : timeRangesStr
    } catch (error) {
      console.error('Error parsing time ranges:', error)
      return []
    }
  }
} 