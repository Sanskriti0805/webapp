import { createClient } from '@deepgram/sdk';
import { DEEPGRAM_CONFIG, validateDeepgramConfig } from '@/lib/config/deepgram';

// Validate configuration
validateDeepgramConfig();

const DEEPGRAM_API_KEY = process.env.DEEPGRAM_API_KEY!;
const DEEPGRAM_PROJECT_ID = process.env.DEEPGRAM_PROJECT_ID!;
const deepgram = createClient(DEEPGRAM_API_KEY);

export interface DeepgramUsageData {
  hours: number;
  requests: number;
  start?: string;
  end?: string;
}

/**
 * Optimized Deepgram Management API service for usage tracking
 * Principal Engineer Standards: Minimal API calls, efficient batching, robust error handling
 */
export class DeepgramUsageService {
  private static usageCache = new Map<string, { data: DeepgramUsageData; timestamp: number }>();

  /**
   * Get usage data for multiple request IDs with optimal batching
   * Uses caching and batching to minimize API calls
   */
  static async getUsageByRequestIds(requestIds: string[]): Promise<DeepgramUsageData> {
    if (!requestIds.length) {
      return { hours: 0, requests: 0 };
    }

    // Remove duplicates and filter cached results
    const uniqueIds = [...new Set(requestIds)];
    const uncachedIds: string[] = [];
    let totalHours = 0;
    let totalRequests = 0;

    // Check cache first
    const now = Date.now();
    for (const id of uniqueIds) {
      const cached = this.usageCache.get(id);
      if (cached && (now - cached.timestamp) < DEEPGRAM_CONFIG.cacheTtl) {
        totalHours += cached.data.hours;
        totalRequests += cached.data.requests;
      } else {
        uncachedIds.push(id);
      }
    }

    // Batch process uncached IDs
    if (uncachedIds.length > 0) {
      const batchResults = await this.processBatchedRequests(uncachedIds);
      totalHours += batchResults.hours;
      totalRequests += batchResults.requests;
    }

    return {
      hours: totalHours,
      requests: totalRequests,
      start: new Date().toISOString(),
      end: new Date().toISOString()
    };
  }

  /**
   * Process request IDs in optimized batches
   */
  private static async processBatchedRequests(requestIds: string[]): Promise<DeepgramUsageData> {
    let totalHours = 0;
    let totalRequests = 0;

    // Process in batches to avoid rate limits
    for (let i = 0; i < requestIds.length; i += DEEPGRAM_CONFIG.batchSize) {
      const batch = requestIds.slice(i, i + DEEPGRAM_CONFIG.batchSize);
      const batchPromises = batch.map(id => this.fetchSingleUsage(id));
      
      try {
        const results = await Promise.allSettled(batchPromises);
        
        results.forEach((result, index) => {
          if (result.status === 'fulfilled' && result.value) {
            totalHours += result.value.hours;
            totalRequests += result.value.requests;
            
            // Cache successful results
            this.usageCache.set(batch[index], {
              data: result.value,
              timestamp: Date.now()
            });
          }
        });
      } catch (error) {
        console.error(`Batch processing error for batch starting at ${i}:`, error);
      }

      // Small delay between batches to respect rate limits
      if (i + DEEPGRAM_CONFIG.batchSize < requestIds.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    return { hours: totalHours, requests: totalRequests };
  }

  /**
   * Fetch usage for a single request ID with retry logic
   */
  private static async fetchSingleUsage(requestId: string): Promise<DeepgramUsageData | null> {
    for (let attempt = 0; attempt <= DEEPGRAM_CONFIG.retryAttempts; attempt++) {
      try {
        // Use actual Deepgram Management API
        const response = await deepgram.manage.getProjectUsageRequest(
          DEEPGRAM_PROJECT_ID!,
          requestId
        );

        // Extract duration from the response (flexible structure handling)
        if (response && response.result) {
          const result = response.result as any; // Type assertion for flexibility
          
          // Try different possible field names for duration
          const durationSeconds = result.duration || result.audio_duration || result.total_duration || 0;
          const hours = durationSeconds / 3600; // Convert seconds to hours
          
          return {
            hours: hours,
            requests: 1, // Each request ID represents one request
            start: result.start_time || result.created || new Date().toISOString(),
            end: result.end_time || result.completed || new Date().toISOString()
          };
        }
        
        return { hours: 0, requests: 0 };
      } catch (error: any) {
        if (attempt === DEEPGRAM_CONFIG.retryAttempts) {
          console.error(`Failed to fetch Deepgram usage for request ${requestId} after ${DEEPGRAM_CONFIG.retryAttempts + 1} attempts:`, error.message);
          return null;
        }
        
        // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
    return null;
  }

  /**
   * Clear expired cache entries (called periodically)
   */
  static clearExpiredCache(): void {
    const now = Date.now();
    for (const [key, value] of this.usageCache.entries()) {
      if (now - value.timestamp > DEEPGRAM_CONFIG.cacheTtl) {
        this.usageCache.delete(key);
      }
    }
  }
}

// Periodic cache cleanup
setInterval(() => {
  DeepgramUsageService.clearExpiredCache();
}, 600000); // Every 10 minutes
