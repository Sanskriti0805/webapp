// Doctor related types

interface IDoctor {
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
  slots: IAvailabilitySlot[]
  image?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
  defaultSessionDuration: number
  maxPatientsPerDay: number
  advanceBookingDays: number
}

interface IAvailabilityTimeRange {
  startTime: string;
  endTime: string;
}

interface IAvailabilitySlot {
  id: string;
  startDate: string;
  daysOfWeek: number[];
  isRecurring: boolean;
  repeatUntil?: string;
  frequency: 'weekly' | 'monthly';
  timeRanges: string | IAvailabilityTimeRange[]; // Stored as JSON string in DB, parsed to array in API
  timeZone: string;
}

// Form state interface for adding new availability slots
interface IAvailabilitySlotForm {
  daysOfWeek: number[];
  isRecurring: boolean;
  frequency: 'weekly' | 'monthly';
  startDate?: string;
  repeatUntil?: string;
  timeRanges: IAvailabilityTimeRange[];
}


// API response types
type IDoctorsResponse = IApiResponse<IDoctor[]>; 