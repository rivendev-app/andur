import { AIProvider, ErrorGroup, AIAnalysisResult } from '../types';

export class AIEngine {
    constructor(private provider: AIProvider) { }

    async analyze(errorGroup: ErrorGroup, fileContexts: Record<string, string>): Promise<AIAnalysisResult> {
        const context = this.prepareContext(fileContexts);
        return await this.provider.analyzeError(errorGroup, context);
    }

    async getInsights(groups: ErrorGroup[]): Promise<import('../types').AIInsights> {
        return await this.provider.generateInsights(groups);
    }

    private prepareContext(fileContexts: Record<string, string>): string {
        let contextStr = 'Relevant code context:\n\n';
        for (const [path, content] of Object.entries(fileContexts)) {
            contextStr += `--- File: ${path} ---\n${content}\n\n`;
        }
        return contextStr;
    }
}
