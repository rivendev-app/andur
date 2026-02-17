import { AIProvider, ErrorGroup, AIAnalysisResult } from '../../types';

export class MockAIProvider implements AIProvider {
    name = 'mock';

    async analyzeError(errorGroup: ErrorGroup, context: string): Promise<AIAnalysisResult> {
        const error = errorGroup.representativeError;

        // Simple mock logic based on error message
        if (error.message.includes('undefined')) {
            return {
                explanation: 'The code is attempting to access a property on an undefined object. This usually happens when the data has not been loaded yet or the object is missing from the state.',
                suggestedFix: 'Add a null check or optional chaining before accessing the property.',
                filesToModify: ['src/components/UserProfile.tsx'],
                confidence: 0.95,
                usage: { inputTokens: 450, outputTokens: 150 }
            };
        }

        return {
            explanation: 'Analysis for: ' + error.message,
            suggestedFix: '// This is a mock fix recommendation\nconsole.log("Fixing error:", error);',
            filesToModify: ['src/utils/helper.ts'],
            confidence: 0.7,
            usage: { inputTokens: 300, outputTokens: 80 }
        };
    }

    async generateInsights(groups: ErrorGroup[]): Promise<import('../../types').AIInsights> {
        return {
            summary: `Analysis of ${groups.length} error groups revealed potential issues with authentication and database connectivity.`,
            categories: [
                { name: 'Authentication', count: 5 },
                { name: 'Database', count: 3 }
            ],
            usage: { inputTokens: 120, outputTokens: 60 }
        };
    }
}
