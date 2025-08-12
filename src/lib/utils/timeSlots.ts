// Global types are now available without imports
import { MockDatabase } from '@/lib/db/mockData'

export async function generateTimeSlots(
  doctor: Doctor,
  date: Date,
  daysAhead: number = 14
): Promise<DaySchedule[]> {
  const schedules: DaySchedule[] = []

  type MockAvailability = {
    dayOfWeek: number
    startTime: string
    endTime: string
    slotDuration: number
    breakTimes?: { startTime: string; endTime: string }[]
  }
  
  for (let i = 0; i < daysAhead; i++) {
    const currentDate = new Date(date)
    currentDate.setDate(date.getDate() + i)
    
    // Skip past dates
    if (currentDate < new Date()) continue
    
    const dayOfWeek = currentDate.getDay()
    const dateStr = formatDate(currentDate)
    
    // Prefer structured slots; otherwise use mock availability format
    const availabilityFromSlots: IAvailabilitySlot[] | undefined = (doctor as unknown as { slots?: IAvailabilitySlot[] }).slots
    const availabilityFromMock: MockAvailability[] | undefined = (doctor as unknown as { availability?: MockAvailability[] }).availability

    const slot = availabilityFromSlots?.find((s) => s.daysOfWeek.includes(dayOfWeek))
    const mock = availabilityFromMock?.find((a) => a.dayOfWeek === dayOfWeek)

    if (!slot && !mock) {
      continue
    }
    
    // Get existing appointments for this doctor on this date
    let existingAppointments: Array<{ date: Date; startTime: string }> = []
    try {
      existingAppointments = MockDatabase.getAppointmentsByDoctor(doctor.id)
        .filter((apt) => formatDate(apt.date) === dateStr)
    } catch {
      existingAppointments = []
    }

    if (slot) {
      // Use first time range; if multiple, generate per range and merge
      const timeRanges = slot.timeRanges || []
      const allSlots: TimeSlot[] = []
      for (const range of timeRanges) {
        const slots = generateSlotsForDay(
          range.startTime,
          range.endTime,
          // fall back to default 30 if no explicit duration on slot; UI typically uses defaultSessionDuration
          (doctor.defaultSessionDuration || 30),
          [],
          existingAppointments.map((apt) => apt.startTime)
        )
        allSlots.push(...slots)
      }
      if (allSlots.length > 0) {
        schedules.push({ date: dateStr, dayOfWeek, slots: allSlots })
      }
      continue
    }

    if (mock) {
      const slots = generateSlotsForDay(
        mock.startTime,
        mock.endTime,
        mock.slotDuration,
        mock.breakTimes || [],
        existingAppointments.map((apt) => apt.startTime)
      )
      if (slots.length > 0) {
        schedules.push({ date: dateStr, dayOfWeek, slots })
      }
    }
  }
  
  return schedules
}

function generateSlotsForDay(
  startTime: string,
  endTime: string,
  slotDuration: number,
  breakTimes: { startTime: string; endTime: string }[],
  bookedTimes: string[]
): TimeSlot[] {
  const slots: TimeSlot[] = []
  
  const start = timeToMinutes(startTime)
  const end = timeToMinutes(endTime)
  
  for (let current = start; current < end; current += slotDuration) {
    const timeStr = minutesToTime(current)
    
    // Check if this time conflicts with break times
    const isBreakTime = breakTimes.some(breakTime => {
      const breakStart = timeToMinutes(breakTime.startTime)
      const breakEnd = timeToMinutes(breakTime.endTime)
      return current >= breakStart && current < breakEnd
    })
    
    if (isBreakTime) continue
    
    // Check if this time is already booked
    const isBooked = bookedTimes.includes(timeStr)
    
    slots.push({
      time: timeStr,
      isAvailable: !isBooked
    })
  }
  
  return slots
}

function timeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(':').map(Number)
  return hours * 60 + minutes
}

function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`
}

function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = (date.getMonth() + 1).toString().padStart(2, '0')
  const day = date.getDate().toString().padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatDisplayDate(dateString: string): string {
  const date = new Date(dateString + 'T00:00:00')
  return date.toLocaleDateString('en-US', { 
    weekday: 'long', 
    month: 'long', 
    day: 'numeric',
    year: 'numeric'
  })
}

export function formatDisplayTime(timeString: string): string {
  const [hours, minutes] = timeString.split(':')
  const hour24 = parseInt(hours)
  const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24
  const ampm = hour24 >= 12 ? 'PM' : 'AM'
  return `${hour12}:${minutes} ${ampm}`
} 