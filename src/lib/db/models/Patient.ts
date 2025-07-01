import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IPatient extends Document {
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

const AddressSchema = new Schema({
  street: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  zipCode: { type: String, required: true }
})

const EmergencyContactSchema = new Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  relationship: { type: String, required: true }
})

const InsuranceInfoSchema = new Schema({
  provider: { type: String, required: true },
  policyNumber: { type: String, required: true },
  groupNumber: { type: String, required: true }
})

const PatientSchema = new Schema<IPatient>({
  clerkUserId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  dateOfBirth: { type: Date, required: true },
  gender: { type: String, enum: ['male', 'female', 'other'], required: true },
  address: { type: AddressSchema, required: true },
  emergencyContact: { type: EmergencyContactSchema, required: true },
  medicalHistory: [{ type: String }],
  allergies: [{ type: String }],
  currentMedications: [{ type: String }],
  insuranceInfo: { type: InsuranceInfoSchema },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
})

// Update the updatedAt field before saving
PatientSchema.pre('save', function(next) {
  this.updatedAt = new Date()
  next()
})

// Safely get or create the model
const getPatientModel = (): Model<IPatient> => {
  if (mongoose.models && mongoose.models.Patient) {
    return mongoose.models.Patient as Model<IPatient>
  }
  return mongoose.model<IPatient>('Patient', PatientSchema)
}

export default getPatientModel() 