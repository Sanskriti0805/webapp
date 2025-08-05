import AWS from 'aws-sdk';

// 🔐 AWS S3 Configuration - CREDENTIALS ARE SET HERE  
const s3Config = {
  accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'AKIAWFIPSVCNHCIIS2WX',
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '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',
  region: process.env.AWS_REGION || 'ap-south-1',
};

// ⚠️ WARNING: Remove hardcoded credentials in production!
console.log('🔐 S3 Client Configuration:', {
  region: s3Config.region,
  accessKeyId: s3Config.accessKeyId ? `${s3Config.accessKeyId.substring(0, 8)}...` : 'NOT SET',
  secretKeyConfigured: !!s3Config.secretAccessKey,
  usingEnvironmentVars: !!process.env.AWS_ACCESS_KEY_ID
});

const s3 = new AWS.S3(s3Config);

/**
 * Extract bucket and key from S3 URL
 * @param s3Url - Full S3 URL like "https://test-livconnect-1.s3.amazonaws.com/muscle-img/trapezius_muscle.jpeg"
 */
function parseS3Url(s3Url: string): { bucket: string; key: string } | null {
  try {
    const url = new URL(s3Url);
    
    // Handle different S3 URL formats
    let bucket: string;
    let key: string;
    
    if (url.hostname.includes('.s3.')) {
      // Format: bucket.s3.region.amazonaws.com/key
      bucket = url.hostname.split('.')[0];
      key = url.pathname.substring(1); // Remove leading slash
    } else if (url.hostname === 's3.amazonaws.com') {
      // Format: s3.amazonaws.com/bucket/key
      const pathParts = url.pathname.substring(1).split('/');
      bucket = pathParts[0];
      key = pathParts.slice(1).join('/');
    } else {
      return null;
    }
    
    return { bucket, key };
  } catch (error) {
    console.error('❌ Error parsing S3 URL:', error);
    return null;
  }
}

/**
 * Fetch image data from S3 and return as base64 data URL
 * @param s3Url - S3 URL of the image
 * @returns Promise<string> - Base64 data URL or empty string on error
 */
export async function fetchImageFromS3(s3Url: string): Promise<string> {
  try {
    // // Check if AWS credentials are available
    // if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    //   console.warn('⚠️ AWS credentials not available for image fetching');
    //   return '';
    // }
    
    console.log('🔍 Fetching image from S3:', s3Url);
    
    const parsedUrl = parseS3Url(s3Url);
    if (!parsedUrl) {
      throw new Error('Invalid S3 URL format');
    }
    
    const { bucket, key } = parsedUrl;
    console.log('🪣 S3 Bucket:', bucket, 'Key:', key);
    
    // Get object from S3
    const params = {
      Bucket: bucket,
      Key: key,
    };
    
    const data = await s3.getObject(params).promise();
    
    if (!data.Body) {
      throw new Error('No data received from S3');
    }
    
    // Check file size (optional limit for base64 conversion)
    const contentLength = data.ContentLength || 0;
    const maxSize = 5 * 1024 * 1024; // 5MB limit
    if (contentLength > maxSize) {
      console.warn(`⚠️ Image too large for base64 conversion: ${contentLength} bytes`);
      return '';
    }
    
    // Convert to base64
    const base64 = Buffer.from(data.Body as Uint8Array).toString('base64');
    
    // Determine content type
    const contentType = data.ContentType || 'image/jpeg';
    
    // Create data URL
    const dataUrl = `data:${contentType};base64,${base64}`;
    
    console.log('✅ Image fetched successfully, size:', base64.length, 'bytes');
    return dataUrl;
    
  } catch (error) {
    console.error('❌ Error fetching image from S3:', error);
    return '';
  }
}

/**
 * Generate a presigned URL for S3 object access
 * @param s3Url - S3 URL of the image
 * @param expiresIn - URL expiration time in seconds (default: 1 hour)
 * @returns Promise<string> - Presigned URL or empty string on error
 */
export async function generatePresignedUrl(s3Url: string, expiresIn: number = 3600): Promise<string> {
  const startTime = Date.now();
  
  try {
    console.log(`🔗 [S3-CLIENT] Generating presigned URL for: ${s3Url}`);
    console.log(`⏰ [S3-CLIENT] URL will expire in: ${expiresIn}s (${(expiresIn / 3600).toFixed(1)} hours)`);
    
    const parsedUrl = parseS3Url(s3Url);
    if (!parsedUrl) {
      throw new Error('Invalid S3 URL format');
    }
    
    const { bucket, key } = parsedUrl;
    console.log(`🪣 [S3-CLIENT] S3 Bucket: ${bucket}, Key: ${key}`);
    
    // Generate presigned URL
    const params = {
      Bucket: bucket,
      Key: key,
      Expires: expiresIn, // URL expires in specified seconds
    };
    
    console.log(`🎯 [S3-CLIENT] Generating signed URL with params:`, {
      bucket: params.Bucket,
      key: params.Key,
      expires: `${params.Expires}s`
    });
    
    const presignedUrl = await s3.getSignedUrlPromise('getObject', params);
    const processingTime = Date.now() - startTime;
    
    console.log(`✅ [S3-CLIENT] Presigned URL generated successfully in ${processingTime}ms`);
    console.log(`🔗 [S3-CLIENT] URL length: ${presignedUrl.length} characters`);
    
    return presignedUrl;
    
  } catch (error) {
    const processingTime = Date.now() - startTime;
    console.error(`❌ [S3-CLIENT] Error generating presigned URL after ${processingTime}ms:`, error);
    return '';
  }
}

/**
 * Check if S3 object exists
 * @param s3Url - S3 URL to check
 * @returns Promise<boolean>
 */
export async function checkS3ImageExists(s3Url: string): Promise<boolean> {
  try {
    const parsedUrl = parseS3Url(s3Url);
    if (!parsedUrl) return false;
    
    const { bucket, key } = parsedUrl;
    
    await s3.headObject({
      Bucket: bucket,
      Key: key,
    }).promise();
    
    return true;
  } catch (error) {
    console.error('❌ S3 object does not exist:', error);
    return false;
  }
}

/**
 * Get image metadata from S3
 * @param s3Url - S3 URL to check
 * @returns Promise<object> - Metadata object or null on error
 */
export async function getS3ImageMetadata(s3Url: string): Promise<unknown> {
  try {
    const parsedUrl = parseS3Url(s3Url);
    if (!parsedUrl) return null;
    
    const { bucket, key } = parsedUrl;
    
    const metadata = await s3.headObject({
      Bucket: bucket,
      Key: key,
    }).promise();
    
    return {
      contentType: metadata.ContentType,
      contentLength: metadata.ContentLength,
      lastModified: metadata.LastModified,
      etag: metadata.ETag
    };
  } catch (error) {
    console.error('❌ Error getting S3 metadata:', error);
    return null;
  }
} 