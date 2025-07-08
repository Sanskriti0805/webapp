// Database schema definitions
// This would typically use a real database like PostgreSQL, MySQL, or MongoDB
// For now, we'll create TypeScript interfaces and mock data

export interface Doctor {
  id: string
  clerkUserId?: string
  name: string
  email: string
  phone: string
  specialty: string
  experience: number
  rating: number
  consultationFee: number
  location: string
  bio: string
  education: string[]
  languages: string[]
  availability: DoctorAvailability[]
  image?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface DoctorAvailability {
  dayOfWeek: number // 0 = Sunday, 1 = Monday, etc.
  startTime: string // "09:00"
  endTime: string // "17:00"
  slotDuration: number // in minutes, e.g., 30
  breakTimes?: {
    startTime: string
    endTime: string
  }[]
}

export interface Patient {
  id: string
  clerkUserId: string
  name: string
  email: string
  phone: string
  dateOfBirth: Date
  gender: 'male' | 'female' | 'other'
  address: {
    street: string
    city: string
    state: string
    zipCode: string
  }
  emergencyContact: {
    name: string
    phone: string
    relationship: string
  }
  medicalHistory: string[]
  allergies: string[]
  currentMedications: string[]
  insuranceInfo?: {
    provider: string
    policyNumber: string
    groupNumber: string
  }
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Appointment {
  id: string
  patientId?: string
  doctorId: string
  date: Date
  startTime: string
  endTime: string
  status: 'scheduled' | 'confirmed' | 'in-progress' | 'completed' | 'cancelled' | 'no-show'
  type: 'consultation' | 'follow-up' | 'check-up' | 'emergency' | 'specialist'
  reason: string
  notes?: string
  symptoms?: string[]
  diagnosis?: string
  prescription?: string
  followUpRequired: boolean
  followUpDate?: Date
  paymentStatus: 'pending' | 'paid' | 'refunded'
  paymentAmount: number
  stripePaymentIntentId?: string
  stripeSessionId?: string
  reminderSent: boolean
  guestName?: string
  guestEmail?: string
  guestPhone?: string
  createdAt: Date
  updatedAt: Date
}

export interface TimeSlot {
  time: string
  isAvailable: boolean
  appointmentId?: string
}

export interface DaySchedule {
  date: string
  dayOfWeek: number
  slots: TimeSlot[]
}

// Enums for better type safety
export const AppointmentStatus = {
  SCHEDULED: 'scheduled',
  CONFIRMED: 'confirmed',
  IN_PROGRESS: 'in-progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no-show'
} as const

export const AppointmentType = {
  CONSULTATION: 'consultation',
  FOLLOW_UP: 'follow-up',
  CHECK_UP: 'check-up',
  EMERGENCY: 'emergency',
  SPECIALIST: 'specialist'
} as const

export const PaymentStatus = {
  PENDING: 'pending',
  PAID: 'paid',
  REFUNDED: 'refunded'
} as const 