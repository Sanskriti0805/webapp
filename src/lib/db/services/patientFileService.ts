import { MultiTenantDatabase } from '@/lib/tenancy/multi-tenant-db'
import PatientFile, { IPatientFile } from '../models/PatientFile'
import { TenantConfigService } from '@/lib/tenancy/tenant-config'

export interface CreatePatientFileData {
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
  uploadedBy: string
}

export class PatientFileService {
  /**
   * Get PatientFile model for specific tenant
   */
  private static async getPatientFileModel(tenantId: string) {
    return await MultiTenantDatabase.getModel<IPatientFile>(
      tenantId,
      'PatientFile',
      PatientFile.schema
    )
  }

  /**
   * Create a new patient file record
   */
  static async createPatientFile(fileData: CreatePatientFileData) {
    const model = await this.getPatientFileModel(fileData.tenantId)
    if (!model) {
      throw new Error(`Failed to get PatientFile model for tenant: ${fileData.tenantId}`)
    }

    const patientFile = new model(fileData)
    const savedFile = await patientFile.save()
    
    return {
      ...savedFile.toObject(),
      id: savedFile._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }
  }

  /**
   * Get all files for a specific patient within a tenant
   */
  static async getPatientFiles(tenantId: string, patientId: string) {
    const model = await this.getPatientFileModel(tenantId)
    if (!model) {
      throw new Error(`Failed to get PatientFile model for tenant: ${tenantId}`)
    }

    const files = await model.find({
      tenantId: tenantId,
      patientId: patientId,
      isActive: true
    }).sort({ uploadedAt: -1 }).lean()
    
    return files.map(file => ({
      ...file,
      id: file._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }))
  }

  /**
   * Get a specific file by ID within a tenant
   */
  static async getPatientFileById(tenantId: string, fileId: string) {
    const model = await this.getPatientFileModel(tenantId)
    if (!model) {
      throw new Error(`Failed to get PatientFile model for tenant: ${tenantId}`)
    }

    const file = await model.findOne({
      _id: fileId,
      tenantId: tenantId,
      isActive: true
    }).lean()
    
    if (!file) return null
    
    return {
      ...file,
      id: file._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }
  }

  /**
   * Get files by category for a patient within a tenant
   */
  static async getPatientFilesByCategory(tenantId: string, patientId: string, category: string) {
    const model = await this.getPatientFileModel(tenantId)
    if (!model) {
      throw new Error(`Failed to get PatientFile model for tenant: ${tenantId}`)
    }

    const files = await model.find({
      tenantId: tenantId,
      patientId: patientId,
      category: category,
      isActive: true
    }).sort({ uploadedAt: -1 }).lean()
    
    return files.map(file => ({
      ...file,
      id: file._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }))
  }

  /**
   * Update a patient file within a tenant
   */
  static async updatePatientFile(tenantId: string, fileId: string, updates: Partial<CreatePatientFileData>) {
    const model = await this.getPatientFileModel(tenantId)
    if (!model) {
      throw new Error(`Failed to get PatientFile model for tenant: ${tenantId}`)
    }

    const file = await model.findByIdAndUpdate(
      fileId,
      { ...updates, updatedAt: new Date() },
      { new: true }
    ).lean()
    
    if (!file) return null
    
    return {
      ...file,
      id: file._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }
  }

  /**
   * Soft delete a patient file within a tenant (mark as inactive)
   */
  static async deletePatientFile(tenantId: string, fileId: string) {
    const model = await this.getPatientFileModel(tenantId)
    if (!model) {
      throw new Error(`Failed to get PatientFile model for tenant: ${tenantId}`)
    }

    const file = await model.findByIdAndUpdate(
      fileId,
      { isActive: false, updatedAt: new Date() },
      { new: true }
    ).lean()
    
    if (!file) return null
    
    return {
      ...file,
      id: file._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }
  }

  /**
   * Get file statistics for a patient within a tenant
   */
  static async getPatientFileStats(tenantId: string, patientId: string) {
    const model = await this.getPatientFileModel(tenantId)
    if (!model) {
      throw new Error(`Failed to get PatientFile model for tenant: ${tenantId}`)
    }

    const stats = await model.aggregate([
      {
        $match: {
          tenantId: tenantId,
          patientId: patientId,
          isActive: true
        }
      },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalSize: { $sum: '$fileSize' }
        }
      }
    ])
    
    return stats
  }

  /**
   * Search files by filename or description within a tenant
   */
  static async searchPatientFiles(tenantId: string, patientId: string, searchTerm: string) {
    const model = await this.getPatientFileModel(tenantId)
    if (!model) {
      throw new Error(`Failed to get PatientFile model for tenant: ${tenantId}`)
    }

    const files = await model.find({
      tenantId: tenantId,
      patientId: patientId,
      isActive: true,
      $or: [
        { fileName: { $regex: searchTerm, $options: 'i' } },
        { description: { $regex: searchTerm, $options: 'i' } }
      ]
    }).sort({ uploadedAt: -1 }).lean()
    
    return files.map(file => ({
      ...file,
      id: file._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }))
  }

  /**
   * Get total storage usage for a tenant
   */
  static async getTenantStorageUsage(tenantId: string) {
    const model = await this.getPatientFileModel(tenantId)
    if (!model) {
      throw new Error(`Failed to get PatientFile model for tenant: ${tenantId}`)
    }

    const result = await model.aggregate([
      {
        $match: {
          tenantId: tenantId,
          isActive: true
        }
      },
      {
        $group: {
          _id: null,
          totalSize: { $sum: '$fileSize' },
          totalFiles: { $sum: 1 }
        }
      }
    ])

    return result[0] || { totalSize: 0, totalFiles: 0 }
  }

  /**
   * Validate file upload for tenant limits
   */
  static async validateFileUpload(tenantId: string, fileSize: number, patientId: string) {
    // Check tenant configuration
    const tenantValidation = TenantConfigService.validateFileUpload(tenantId, fileSize)
    if (!tenantValidation.valid) {
      return tenantValidation
    }

    // Check tenant storage limits
    const usage = await this.getTenantStorageUsage(tenantId)
    const limits = TenantConfigService.getTenantLimits(tenantId)
    
    if (limits && usage.totalSize + fileSize > limits.maxStoragePerTenant) {
      return {
        valid: false,
        error: `Storage limit exceeded. Available: ${(limits.maxStoragePerTenant - usage.totalSize) / (1024 * 1024)}MB`
      }
    }

    // Check patient file count limit
    const patientFiles = await this.getPatientFiles(tenantId, patientId)
    if (limits && patientFiles.length >= limits.maxFilesPerPatient) {
      return {
        valid: false,
        error: `File count limit exceeded for patient. Maximum: ${limits.maxFilesPerPatient} files`
      }
    }

    return { valid: true }
  }
} 