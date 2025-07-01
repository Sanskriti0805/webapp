import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IDoctor extends Document {
  clerkUserId?: string
  name: string
  email: string
  phone?: string
  specialty: string
  experience: number
  rating: number
  consultationFee: number
  location: string
  bio: string
  education: string[]
  languages: string[]
  availability: {
    dayOfWeek: number
    startTime: string
    endTime: string
    slotDuration: number
    breakTimes?: {
      startTime: string
      endTime: string
    }[]
  }[]
  image?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

const DoctorAvailabilitySchema = new Schema({
  dayOfWeek: { type: Number, required: true }, // 0 = Sunday, 1 = Monday, etc.
  startTime: { type: String, required: true }, // "09:00"
  endTime: { type: String, required: true }, // "17:00"
  slotDuration: { type: Number, required: true }, // in minutes, e.g., 30
  breakTimes: [{
    startTime: { type: String, required: true },
    endTime: { type: String, required: true }
  }]
})

const DoctorSchema = new Schema<IDoctor>({
  clerkUserId: { type: String, unique: true, sparse: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: false, default: 'Not provided' },
  specialty: { type: String, required: true },
  experience: { type: Number, required: true },
  rating: { type: Number, required: true, min: 0, max: 5 },
  consultationFee: { type: Number, required: true },
  location: { type: String, required: true },
  bio: { type: String, required: true },
  education: [{ type: String, required: true }],
  languages: [{ type: String, required: true }],
  availability: [DoctorAvailabilitySchema],
  image: { type: String },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
})

// Update the updatedAt field before saving
DoctorSchema.pre('save', function(next) {
  this.updatedAt = new Date()
  next()
})

// Safely get or create the model
const getDoctorModel = (): Model<IDoctor> => {
  if (mongoose.models && mongoose.models.Doctor) {
    return mongoose.models.Doctor as Model<IDoctor>
  }
  return mongoose.model<IDoctor>('Doctor', DoctorSchema)
}

export default getDoctorModel() 