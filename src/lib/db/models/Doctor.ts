import mongoose, { Schema, Model } from 'mongoose'

// Define the slot schema for embedded documents
const DoctorSlotSchema = new Schema({
  id: { type: String, required: true },
  startDate: { type: String, required: true },
  timeRanges: { type: String, default: '[]' }, // Store as JSON string
  daysOfWeek: [{ type: Number, min: 1, max: 7 }],
  isRecurring: { type: Boolean, default: false },
  repeatUntil: { type: String, required: false },
  frequency: { type: String, enum: ['weekly', 'monthly'], default: 'weekly' },
  timeZone: { type: String, required: true }
}, { _id: false })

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
  slots: [DoctorSlotSchema], // Use proper embedded schema
  image: { type: String, required: false },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  // Add missing fields
  defaultSessionDuration: { type: Number, default: 30 },
  maxPatientsPerDay: { type: Number, default: 20 },
  advanceBookingDays: { type: Number, default: 30 }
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