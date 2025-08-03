import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IPatientFile extends Document {
  tenantId: string
  patientId: string
  fileName: string
  fileType: string
  fileSize: number
  s3Key: string
  s3Url: string
  mimeType: string
  category: 'medical_record' | 'consultation_audio' | 'prescription' | 'lab_result' | 'imaging' | 'other'
  description?: string
  uploadedBy: string // doctor or patient ID
  uploadedAt: Date
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

const PatientFileSchema = new Schema<IPatientFile>({
  tenantId: { type: String, required: true, index: true },
  patientId: { type: String, required: true, index: true },
  fileName: { type: String, required: true },
  fileType: { type: String, required: true },
  fileSize: { type: Number, required: true },
  s3Key: { type: String, required: true },
  s3Url: { type: String, required: true },
  mimeType: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['medical_record', 'consultation_audio', 'prescription', 'lab_result', 'imaging', 'other'],
    default: 'other'
  },
  description: { type: String },
  uploadedBy: { type: String, required: true },
  uploadedAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
})

// Update the updatedAt field before saving
PatientFileSchema.pre('save', function(next) {
  this.updatedAt = new Date()
  next()
})

// Create indexes for better query performance
PatientFileSchema.index({ tenantId: 1, patientId: 1, isActive: 1 })
PatientFileSchema.index({ tenantId: 1, category: 1 })
PatientFileSchema.index({ tenantId: 1, uploadedAt: -1 })
PatientFileSchema.index({ tenantId: 1, uploadedBy: 1 })

// Safely get or create the model
const getPatientFileModel = (): Model<IPatientFile> => {
  if (mongoose.models && mongoose.models.PatientFile) {
    return mongoose.models.PatientFile as Model<IPatientFile>
  }
  return mongoose.model<IPatientFile>('PatientFile', PatientFileSchema)
}

export default getPatientFileModel() 