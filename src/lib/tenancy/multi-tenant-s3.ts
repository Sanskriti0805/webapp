import AWS from 'aws-sdk'
import { TenantConfigService } from './tenant-config'

export class MultiTenantS3Client {
  private static clients: Map<string, AWS.S3> = new Map()

  /**
   * Get S3 client for specific tenant
   */
  static getClient(tenantId: string): AWS.S3 | null {
    // Return cached client if exists
    if (this.clients.has(tenantId)) {
      return this.clients.get(tenantId)!
    }

    // Get tenant configuration
    const config = TenantConfigService.getTenantConfig(tenantId)
    if (!config) {
      console.error(`❌ Tenant configuration not found for: ${tenantId}`)
      return null
    }

    // Create new S3 client for tenant
    const s3Client = new AWS.S3({
      accessKeyId: config.aws.accessKeyId,
      secretAccessKey: config.aws.secretAccessKey,
      region: config.aws.region
    })

    // Cache the client
    this.clients.set(tenantId, s3Client)
    
    console.log(`🔧 Created S3 client for tenant: ${tenantId} (${config.name})`)
    return s3Client
  }

  /**
   * Generate presigned URL for tenant-specific S3 object
   */
  static async generatePresignedUrl(
    tenantId: string, 
    s3Url: string, 
    expiresIn: number = 3600
  ): Promise<string> {
    const client = this.getClient(tenantId)
    if (!client) {
      throw new Error(`S3 client not available for tenant: ${tenantId}`)
    }

    const config = TenantConfigService.getTenantConfig(tenantId)
    if (!config) {
      throw new Error(`Tenant configuration not found: ${tenantId}`)
    }

    try {
      // Parse S3 URL to extract bucket and key
      const parsedUrl = this.parseS3Url(s3Url)
      if (!parsedUrl) {
        throw new Error('Invalid S3 URL format')
      }

      // Verify the bucket matches tenant's configured bucket
      // if (parsedUrl.bucket !== config.aws.s3Bucket) {
      //   throw new Error(`S3 bucket mismatch. Expected: ${config.aws.s3Bucket}, Got: ${parsedUrl.bucket}`)
      // }

      const params = {
        Bucket: parsedUrl.bucket,
        Key: parsedUrl.key,
        Expires: expiresIn
      }

      const presignedUrl = await client.getSignedUrlPromise('getObject', params)
      console.log(`✅ Generated presigned URL for tenant ${tenantId}: ${parsedUrl.key}`)
      
      return presignedUrl
    } catch (error) {
      console.error(`❌ Error generating presigned URL for tenant ${tenantId}:`, error)
      throw error
    }
  }

  /**
   * Upload file to tenant-specific S3 bucket
   */
  static async uploadFile(
    tenantId: string,
    key: string,
    body: Buffer,
    contentType: string,
    metadata?: Record<string, string>
  ): Promise<{ Location: string; Key: string; Bucket: string }> {
    const client = this.getClient(tenantId)
    if (!client) {
      throw new Error(`S3 client not available for tenant: ${tenantId}`)
    }

    const config = TenantConfigService.getTenantConfig(tenantId)
    if (!config) {
      throw new Error(`Tenant configuration not found: ${tenantId}`)
    }

    try {
      const uploadParams = {
        Bucket: config.aws.s3Bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        Metadata: metadata
      }

      const result = await client.upload(uploadParams).promise()
      console.log(`✅ File uploaded for tenant ${tenantId}: ${key}`)
      
      return {
        Location: result.Location,
        Key: result.Key,
        Bucket: result.Bucket
      }
    } catch (error) {
      console.error(`❌ Error uploading file for tenant ${tenantId}:`, error)
      throw error
    }
  }

  /**
   * Check if S3 object exists for tenant
   */
  static async checkObjectExists(tenantId: string, s3Url: string): Promise<boolean> {
    const client = this.getClient(tenantId)
    if (!client) {
      return false
    }

    const config = TenantConfigService.getTenantConfig(tenantId)
    if (!config) {
      return false
    }

    try {
      const parsedUrl = this.parseS3Url(s3Url)
      if (!parsedUrl) {
        return false
      }

      // Verify bucket matches tenant configuration
      if (parsedUrl.bucket !== config.aws.s3Bucket) {
        return false
      }

      await client.headObject({
        Bucket: parsedUrl.bucket,
        Key: parsedUrl.key
      }).promise()

      return true
    } catch (error) {
      console.error(`❌ S3 object does not exist for tenant ${tenantId}:`, error)
      return false
    }
  }

  /**
   * Get object metadata for tenant
   */
  static async getObjectMetadata(tenantId: string, s3Url: string): Promise<AWS.S3.HeadObjectOutput | null> {
    const client = this.getClient(tenantId)
    if (!client) {
      return null
    }

    const config = TenantConfigService.getTenantConfig(tenantId)
    if (!config) {
      return null
    }

    try {
      const parsedUrl = this.parseS3Url(s3Url)
      if (!parsedUrl) {
        return null
      }

      // Verify bucket matches tenant configuration
      if (parsedUrl.bucket !== config.aws.s3Bucket) {
        return null
      }

      const metadata = await client.headObject({
        Bucket: parsedUrl.bucket,
        Key: parsedUrl.key
      }).promise()

      return metadata
    } catch (error) {
      console.error(`❌ Error getting object metadata for tenant ${tenantId}:`, error)
      return null
    }
  }

  /**
   * Parse S3 URL to extract bucket and key
   */
  private static parseS3Url(s3Url: string): { bucket: string; key: string } | null {
    try {
      const url = new URL(s3Url)
      
      let bucket: string
      let key: string
      
      if (url.hostname.includes('.s3.')) {
        // Format: bucket.s3.region.amazonaws.com/key
        bucket = url.hostname.split('.')[0]
        key = url.pathname.substring(1) // Remove leading slash
      } else if (url.hostname === 's3.amazonaws.com') {
        // Format: s3.amazonaws.com/bucket/key
        const pathParts = url.pathname.substring(1).split('/')
        bucket = pathParts[0]
        key = pathParts.slice(1).join('/')
      } else {
        return null
      }
      
      return { bucket, key }
    } catch (error) {
      console.error('❌ Error parsing S3 URL:', error)
      return null
    }
  }

  /**
   * Clear cached clients (useful for testing or when credentials change)
   */
  static clearCache(): void {
    this.clients.clear()
    console.log('🧹 Cleared S3 client cache')
  }
} 