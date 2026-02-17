/**
 * Pricing for AI models (USD per 1 Million tokens)
 * Note: These are estimated prices and may change. 
 * Always verify with the provider's official pricing.
 */
export const PRICING: Record<string, { input: number, output: number }> = {
    // OpenAI
    'gpt-4o': { input: 5.00, output: 15.00 },
    'gpt-4-turbo': { input: 10.00, output: 30.00 },
    'gpt-3.5-turbo': { input: 0.50, output: 1.50 },

    // Gemini 2.5 (Hypothetical/Estimated based on 1.5 Pro)
    'gemini-2.5-pro': { input: 3.50, output: 10.50 },
    'gemini-2.5-flash': { input: 0.075, output: 0.30 },
    'gemini-2.5-flash-lite': { input: 0.0375, output: 0.15 },

    // Mock
    'mock-model': { input: 0, output: 0 },
};

export const COST_DISCLAIMER = 'NOTE: This cost is an ESTIMATE based on token counts and standard pricing. Please validate the final costs in your provider\'s billing dashboard.';
