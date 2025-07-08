import { Doctor, DaySchedule, TimeSlot } from '@/lib/db/schema'
import { MongoService } from '@/lib/db/mongoService'
import { MockDatabase } from '@/lib/db/mockData'

export async function generateTimeSlots(
  doctor: Doctor,
  date: Date,
  daysAhead: number = 14
): Promise<DaySchedule[]> {
  const schedules: DaySchedule[] = []
  
  for (let i = 0; i < daysAhead; i++) {
    const currentDate = new Date(date)
    currentDate.setDate(date.getDate() + i)
    
    // Skip past dates
    if (currentDate < new Date()) continue
    
    const dayOfWeek = currentDate.getDay()
    const dateStr = formatDate(currentDate)
    
    // Find doctor's availability for this day
    const availability = doctor.availability.find(avail => avail.dayOfWeek === dayOfWeek)
    
    if (!availability) {
      // Doctor not available on this day
      continue
    }
    
    // Get existing appointments for this doctor on this date
    let existingAppointments: Array<{ date: Date; startTime: string }> = []
    try {
      existingAppointments = await MongoService.getAppointmentsByDoctor(doctor.id)
        .then(appointments => appointments.filter(apt => formatDate(apt.date) === dateStr))
    } catch {
      console.log('MongoDB failed, falling back to mock data for appointments...')
      existingAppointments = MockDatabase.getAppointmentsByDoctor(doctor.id)
        .filter(apt => formatDate(apt.date) === dateStr)
    }

    console.log('dateStr', doctor)
    console.log('existingAppointments', existingAppointments)
    
    // Generate time slots
    const slots = generateSlotsForDay(
      availability.startTime,
      availability.endTime,
      availability.slotDuration,
      availability.breakTimes || [],
      existingAppointments.map(apt => apt.startTime)
    )
    console.log('slots', slots)
    
    if (slots.length > 0) {
      schedules.push({
        date: dateStr,
        dayOfWeek,
        slots
      })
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