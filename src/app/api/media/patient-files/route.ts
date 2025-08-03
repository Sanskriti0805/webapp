import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@clerk/nextjs/server'
import { PatientFileService } from '@/lib/db/services/patientFileService'
import { MultiTenantS3Client } from '@/lib/tenancy/multi-tenant-s3'
import { TenantConfigService } from '@/lib/tenancy/tenant-config'

interface PatientFileResponse {
  id: string
  fileName: string
  fileType: string
  fileSize: number
  mimeType: string
  category: string
  description?: string
  uploadedAt: string
  presignedUrl: string
  expiresAt: string
}

export async function POST(request: NextRequest) {
  // HIPAA Compliance: Verify user authentication
  const user = await currentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Unauthorized access' },
      { status: 401 }
    )
  }

  try {

    // Get tenant ID and patient ID from request body
    const { tenantId, patientId } = await request.json()
    
    if (!tenantId || !patientId) {
      return NextResponse.json(
        { error: 'Tenant ID and Patient ID are required' },
        { status: 400 }
      )
    }

    // Validate tenant exists
    const tenantConfig = TenantConfigService.getTenantConfig(tenantId)
    if (!tenantConfig) {
      return NextResponse.json(
        { error: 'Invalid tenant ID' },
        { status: 400 }
      )
    }

    // HIPAA Compliance: Log access for audit trail
    console.log(`🔐 File access request - User: ${user.id}, Tenant: ${tenantId}, Patient: ${patientId}, Time: ${new Date().toISOString()}`)

    // Get all active files for the patient within the tenant
    const patientFiles = await PatientFileService.getPatientFiles(tenantId, patientId)

    if (!patientFiles || patientFiles.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No files found for this patient',
        files: []
      })
    }

    // Generate presigned URLs for each file using tenant-specific S3 client
    const filesWithPresignedUrls: PatientFileResponse[] = []
    const currentTime = new Date()

    for (const file of patientFiles) {
      try {
        // Generate presigned URL with 1 hour expiration using tenant-specific S3 client
        const presignedUrl = await MultiTenantS3Client.generatePresignedUrl(tenantId, file.s3Url, 3600)
        
        if (presignedUrl) {
          const expiresAt = new Date(currentTime.getTime() + 3600 * 1000)
          
          filesWithPresignedUrls.push({
            id: file.id,
            fileName: file.fileName,
            fileType: file.fileType,
            fileSize: file.fileSize,
            mimeType: file.mimeType,
            category: file.category,
            description: file.description,
            uploadedAt: file.uploadedAt.toISOString(),
            presignedUrl: presignedUrl,
            expiresAt: expiresAt.toISOString()
          })
        } else {
          console.error(`❌ Failed to generate presigned URL for file: ${file.fileName}`)
        }
      } catch (error) {
        console.error(`❌ Error generating presigned URL for file ${file.fileName}:`, error)
        // Continue with other files even if one fails
      }
    }

    // HIPAA Compliance: Log successful access
    console.log(`✅ File access completed - User: ${user.id}, Tenant: ${tenantId}, Patient: ${patientId}, Files: ${filesWithPresignedUrls.length}`)

    return NextResponse.json({
      success: true,
      message: `Found ${filesWithPresignedUrls.length} files for patient`,
      files: filesWithPresignedUrls,
      totalFiles: filesWithPresignedUrls.length,
      generatedAt: currentTime.toISOString(),
      tenant: {
        id: tenantId,
        name: tenantConfig.name
      }
    })

  } catch (error) {
    console.error('❌ Error in patient files API:', error)
    
    // HIPAA Compliance: Log errors for audit trail
    const userId = user?.id || 'unknown'
    console.error(`🔐 File access error - User: ${userId}, Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    
    return NextResponse.json(
      { 
        error: 'Failed to retrieve patient files',
        details: process.env.NODE_ENV === 'development' ? error instanceof Error ? error.message : 'Unknown error' : 'Internal server error'
      },
      { status: 500 }
    )
  }
}

// GET method for retrieving file metadata without presigned URLs (for listing purposes)
export async function GET(request: NextRequest) {
  try {
    // HIPAA Compliance: Verify user authentication
    const user = await currentUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenantId')
    const patientId = searchParams.get('patientId')
    
    if (!tenantId || !patientId) {
      return NextResponse.json(
        { error: 'Tenant ID and Patient ID are required' },
        { status: 400 }
      )
    }

    // Validate tenant exists
    const tenantConfig = TenantConfigService.getTenantConfig(tenantId)
    if (!tenantConfig) {
      return NextResponse.json(
        { error: 'Invalid tenant ID' },
        { status: 400 }
      )
    }

    // Get all active files for the patient within the tenant (metadata only)
    const patientFiles = await PatientFileService.getPatientFiles(tenantId, patientId)

    return NextResponse.json({
      success: true,
      message: `Found ${patientFiles.length} files for patient`,
      files: patientFiles.map(file => ({
        id: file.id,
        fileName: file.fileName,
        fileType: file.fileType,
        fileSize: file.fileSize,
        mimeType: file.mimeType,
        category: file.category,
        description: file.description,
        uploadedAt: file.uploadedAt.toISOString(),
        uploadedBy: file.uploadedBy
      })),
      totalFiles: patientFiles.length,
      tenant: {
        id: tenantId,
        name: tenantConfig.name
      }
    })

  } catch (error) {
    console.error('❌ Error in patient files metadata API:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve patient file metadata' },
      { status: 500 }
    )
  }
} 