import * as fs from 'fs';
import * as path from 'path';

export interface ModelUsage {
    inputTokens: number;
    outputTokens: number;
}

export interface ProviderUsage {
    [model: string]: ModelUsage;
}

export interface UsageState {
    [provider: string]: ProviderUsage;
}

export class UsageTracker {
    private static filePath = path.join(process.cwd(), '.andur-usage.json');

    static load(): UsageState {
        if (!fs.existsSync(this.filePath)) {
            return {};
        }
        try {
            return JSON.parse(fs.readFileSync(this.filePath, 'utf-8'));
        } catch {
            return {};
        }
    }

    static record(provider: string, model: string, input: number, output: number) {
        const state = this.load();

        if (!state[provider]) {
            state[provider] = {};
        }
        if (!state[provider][model]) {
            state[provider][model] = { inputTokens: 0, outputTokens: 0 };
        }

        state[provider][model].inputTokens += input;
        state[provider][model].outputTokens += output;

        fs.writeFileSync(this.filePath, JSON.stringify(state, null, 2));
    }
}
