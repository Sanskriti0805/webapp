export interface DeepgramModelPricing {
  pricePerMinute: number;
  model: string;
  description: string;
}

export interface DeepgramPricingConfig {
  [modelName: string]: DeepgramModelPricing;
}

export const DEEPGRAM_PRICING: DeepgramPricingConfig = {
  'nova-3-medical': {
    pricePerMinute: 0.0077,
    model: 'nova-3-medical',
    description: 'Nova-3 Medical Specialized'
  },
};

/**
 * Model usage configuration - maps use cases to models
 */
export const DEEPGRAM_MODEL_USAGE = {
  MEDICAL_TRANSCRIPTION: 'nova-3-medical', // High-accuracy medical transcription
} as const;


export function calculateDeepgramCost(
  modelName: string,
  minutes: number
): number {
  const pricing = DEEPGRAM_PRICING[modelName];
  
  if (!pricing) {
    console.warn(`Unknown Deepgram model pricing for: ${modelName}. Using Nova-3 Medical pricing as fallback.`);
    const fallbackPricing = DEEPGRAM_PRICING['nova-3-medical'];
    return minutes * fallbackPricing.pricePerMinute;
  }
  
  return minutes * pricing.pricePerMinute;
}


export function getDeepgramCostBreakdown(
  modelName: string,
  minutes: number
): {
  minutes: number;
  pricePerMinute: number;
  totalCost: number;
  model: string;
  description: string;
} {
  const pricing = DEEPGRAM_PRICING[modelName] || DEEPGRAM_PRICING['nova-3-medical'];
  
  return {
    minutes,
    pricePerMinute: pricing.pricePerMinute,
    totalCost: minutes * pricing.pricePerMinute,
    model: modelName,
    description: pricing.description,
  };
}

export function formatDeepgramCost(cost: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 4,
    maximumFractionDigits: 6,
  }).format(cost);
}

export function getEstimatedDeepgramCost(
  useCase: keyof typeof DEEPGRAM_MODEL_USAGE,
  minutes: number
): number {
  const modelName = DEEPGRAM_MODEL_USAGE[useCase];
  return calculateDeepgramCost(modelName, minutes);
}

export function convertHoursToMinutes(hours: number): number {
  return hours * 60;
}

export function convertSecondsToMinutes(seconds: number): number {
  return seconds / 60;
}
