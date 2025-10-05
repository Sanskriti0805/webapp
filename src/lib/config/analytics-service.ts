// Analytics Service Configuration
export const ANALYTICS_SERVICE_CONFIG = {
  // Base URL for the analytics service
  BASE_URL: process.env.NEXT_PUBLIC_ANALYTICS_SERVICE_URL || 'http://localhost:3001',
  
  // API endpoints
  ENDPOINTS: {
    TRACK_SESSION: '/api/analytics/track-session',
    TRACK_TOKENS: '/api/analytics/track-tokens',
    TRACK_PDF: '/api/analytics/track-pdf',
    TRACK_DEEPGRAM: '/api/analytics/track-deepgram',
    ADMIN_ANALYTICS: '/api/admin/analytics',
    ADMIN_DOCTORS: '/api/admin/analytics/doctors'
  }
} as const;

// Helper function to get full analytics service URL
export function getAnalyticsServiceUrl(endpoint: string): string {
  return `${ANALYTICS_SERVICE_CONFIG.BASE_URL}${endpoint}`;
}

// Helper function to make analytics API calls
export async function callAnalyticsService(endpoint: string, options: RequestInit = {}) {
  const url = getAnalyticsServiceUrl(endpoint);
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    
    if (!response.ok) {
      console.error(`Analytics service call failed: ${response.status} ${response.statusText}`);
      return null;
    }
    
    return await response.json();
  } catch (error) {
    console.error('Analytics service call error:', error);
    return null;
  }
}

