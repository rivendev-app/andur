import axios from 'axios';

export interface JulesSource {
    name: string;
    id: string;
    githubRepo?: {
        owner: string;
        repo: string;
    };
}

export interface JulesSession {
    name: string;
    id: string;
    title: string;
}

export class JulesProvider {
    private readonly apiKey: string;
    private readonly baseUrl = 'https://jules.googleapis.com/v1alpha';

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    async listSources(): Promise<JulesSource[]> {
        const response = await axios.get(`${this.baseUrl}/sources`, {
            headers: { 'x-goog-api-key': this.apiKey }
        });
        return response.data.sources || [];
    }

    async createSession(sourceName: string, prompt: string, title: string, branch: string = 'main'): Promise<JulesSession> {
        const response = await axios.post(`${this.baseUrl}/sessions`, {
            prompt,
            sourceContext: {
                source: sourceName,
                githubRepoContext: {
                    startingBranch: branch
                }
            },
            title
        }, {
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': this.apiKey
            }
        });
        return response.data;
    }
}
