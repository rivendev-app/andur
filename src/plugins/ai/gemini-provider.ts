import { AIProvider, ErrorGroup, AIAnalysisResult, AIInsights } from '../../types';
import { GoogleGenerativeAI } from '@google/generative-ai';

export class GeminiProvider implements AIProvider {
    name = 'gemini';
    private genAI: GoogleGenerativeAI;

    constructor(private options: { apiKey: string, model: string }) {
        this.genAI = new GoogleGenerativeAI(this.options.apiKey);
    }

    async analyzeError(errorGroup: ErrorGroup, context: string): Promise<AIAnalysisResult> {
        const model = this.genAI.getGenerativeModel({
            model: this.options.model,
            generationConfig: { responseMimeType: "application/json" }
        });

        const error = errorGroup.representativeError;
        const prompt = `
            You are an expert software engineer. Analyze the following production error and suggest a fix.
            
            Error Message: ${error.message}
            Stack Trace: ${error.stackTrace}
            ${context}

            Respond with a JSON object following this interface:
            {
                "explanation": "Brief explanation of why this error is happening",
                "suggestedFix": "Code snippet or step-by-step fix",
                "filesToModify": ["path/to/file1", "path/to/file2"],
                "confidence": 0.0 to 1.0
            }
        `;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const analysis = JSON.parse(responseText);

        const usage = result.response.usageMetadata;

        return {
            ...analysis,
            usage: usage ? {
                inputTokens: usage.promptTokenCount,
                outputTokens: usage.candidatesTokenCount
            } : undefined
        };
    }

    async generateInsights(groups: ErrorGroup[]): Promise<AIInsights> {
        const model = this.genAI.getGenerativeModel({
            model: this.options.model,
            generationConfig: { responseMimeType: "application/json" }
        });

        const groupsData = groups.map(g => ({
            hash: g.hash,
            message: g.representativeError.message,
            count: g.count
        }));

        const prompt = `
            You are an expert SRE. Summarize these ${groups.length} error groups from production.
            Identify patterns and categorize them.

            Error Groups:
            ${JSON.stringify(groupsData, null, 2)}

            Respond with a JSON object following this interface:
            {
                "summary": "High-level summary of the overall health and main issues",
                "categories": [
                    { "name": "Category Name (e.g., Auth, Database)", "count": 2 }
                ]
            }
        `;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const insights = JSON.parse(responseText);

        const usage = result.response.usageMetadata;

        return {
            ...insights,
            usage: usage ? {
                inputTokens: usage.promptTokenCount,
                outputTokens: usage.candidatesTokenCount
            } : undefined
        };
    }
}
