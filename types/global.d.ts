// Global type declarations - no imports/exports needed

// Appointment related types
declare global {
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

  interface Patient {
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

  interface Appointment {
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

  interface AppointmentWithPatient extends Appointment {
    patient?: {
      name: string;
      email: string;
      phone: string;
    };
  }

  interface AppointmentDisplay {
    id: string;
    patientName: string;
    time: string;
    date: string;
    status: string;
    duration?: string;
    hasRecording?: boolean;
    hasReport?: boolean;
    hasAI?: boolean;
    features?: string[];
  }

  interface TimeSlot {
    time: string
    isAvailable: boolean
    appointmentId?: string
  }

  interface DaySchedule {
    date: string
    dayOfWeek: number
    slots: TimeSlot[]
  }

  // API response types
  interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
  }

  interface PaginatedResponse<T> extends ApiResponse<T[]> {
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }

  type AppointmentsResponse = ApiResponse<AppointmentWithPatient[]>;

  type DoctorsResponse = ApiResponse<Doctor[]>;

  type PatientsResponse = ApiResponse<Patient[]>;

  // Error response types
  interface ApiError {
    error: string;
    message?: string;
    statusCode: number;
    details?: unknown;
  }

  // Request types
  interface CreateAppointmentRequest {
    doctorId: string;
    date: string;
    startTime: string;
    endTime: string;
    reason: string;
    guestName?: string;
    guestEmail?: string;
    guestPhone?: string;
  }

  interface UpdateAppointmentRequest {
    status?: string;
    notes?: string;
    diagnosis?: string;
    prescription?: string;
    followUpRequired?: boolean;
    followUpDate?: string;
  }

  // Common utility types
  interface BreadcrumbItemType {
    name: string;
    href: string;
    isLast: boolean;
  }

  interface QuestionCategory {
    id: string;
    category: string;
    questions: string[];
  }

  interface MuscleSearchResult {
    muscle_name: string;
    description: string;
    s3_url: string;
    score: number;
  }

  interface QdrantSearchResponse {
    success: boolean;
    results: MuscleSearchResult[];
    error?: string;
  }

  interface ComprehendMedicalEntity {
    Id: number;
    Text: string;
    Category: string;
    Type: string;
    Score: number;
    BeginOffset: number;
    EndOffset: number;
    Traits?: Array<{ Name: string; Score: number }>;
    Attributes?: Array<unknown>;
  }

  interface QdrantResult {
    score: number;
    muscle_name?: string;
    'Image URL'?: string;
    presignedUrl?: string;
    imageData?: string;
  }

  interface User {
    id: string
    email: string
    name: string
    role: 'patient' | 'doctor' | 'admin'
    isActive: boolean
    createdAt: Date
    updatedAt: Date
  }
}

export {}; 