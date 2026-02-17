import { LogProvider, AIProvider, RepoProvider, PluginManifest } from '../types';

export class PluginLoader {
    private logProviders: Map<string, LogProvider> = new Map();
    private aiProviders: Map<string, AIProvider> = new Map();
    private repoProviders: Map<string, RepoProvider> = new Map();

    registerLogProvider(provider: LogProvider) {
        this.logProviders.set(provider.name, provider);
    }

    registerAIProvider(provider: AIProvider) {
        this.aiProviders.set(provider.name, provider);
    }

    registerRepoProvider(provider: RepoProvider) {
        this.repoProviders.set(provider.name, provider);
    }

    getLogProvider(name: string): LogProvider {
        const provider = this.logProviders.get(name);
        if (!provider) throw new Error(`Log provider "${name}" not found.`);
        return provider;
    }

    getAIProvider(name: string): AIProvider {
        const provider = this.aiProviders.get(name);
        if (!provider) throw new Error(`AI provider "${name}" not found.`);
        return provider;
    }

    getRepoProvider(name: string): RepoProvider {
        const provider = this.repoProviders.get(name);
        if (!provider) throw new Error(`Repo provider "${name}" not found.`);
        return provider;
    }
}
