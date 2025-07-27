// Doctor related types

interface Doctor {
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

interface DoctorAvailability {
  dayOfWeek: number // 0 = Sunday, 1 = Monday, etc.
  startTime: string // "09:00"
  endTime: string // "17:00"
  slotDuration: number // in minutes, e.g., 30
  breakTimes?: {
    startTime: string
    endTime: string
  }[]
}

// API response types
type DoctorsResponse = ApiResponse<Doctor[]>; 