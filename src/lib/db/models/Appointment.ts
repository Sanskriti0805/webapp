import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IAppointment extends Document {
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
  createdAt: Date
  updatedAt: Date
  guestName?: string
  guestEmail?: string
  guestPhone?: string
}

const AppointmentSchema = new Schema<IAppointment>({
  patientId: { type: String, required: false },
  doctorId: { type: String, required: true },
  date: { type: Date, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show'],
    default: 'scheduled'
  },
  type: { 
    type: String, 
    enum: ['consultation', 'follow-up', 'check-up', 'emergency', 'specialist'],
    default: 'consultation'
  },
  reason: { type: String, required: true },
  notes: { type: String },
  symptoms: [{ type: String }],
  diagnosis: { type: String },
  prescription: { type: String },
  followUpRequired: { type: Boolean, default: false },
  followUpDate: { type: Date },
  paymentStatus: { 
    type: String, 
    enum: ['pending', 'paid', 'refunded'],
    default: 'pending'
  },
  paymentAmount: { type: Number, required: true },
  stripePaymentIntentId: { type: String },
  stripeSessionId: { type: String },
  reminderSent: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  guestName: { type: String },
  guestEmail: { type: String },
  guestPhone: { type: String },
})

// Update the updatedAt field before saving
AppointmentSchema.pre('save', function(next) {
  this.updatedAt = new Date()
  next()
})

// Create indexes for better query performance
AppointmentSchema.index({ patientId: 1 })
AppointmentSchema.index({ doctorId: 1 })
AppointmentSchema.index({ date: 1 })
AppointmentSchema.index({ status: 1 })

// Safely get or create the model
const getAppointmentModel = (): Model<IAppointment> => {
  if (mongoose.models && mongoose.models.Appointment) {
    return mongoose.models.Appointment as Model<IAppointment>
  }
  return mongoose.model<IAppointment>('Appointment', AppointmentSchema)
}

export default getAppointmentModel() 