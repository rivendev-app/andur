import { z } from 'zod';
import { AndurConfig } from '../types';
import * as path from 'path';
import * as fs from 'fs';

const validateConfig = (config: any): AndurConfig => {
    if (!config.logs || !config.ai || !config.repo) {
        throw new Error('Invalid config: missing logs, ai, or repo section');
    }
    return config as AndurConfig;
};

export class ConfigLoader {
    static async loadConfig(configPath?: string): Promise<AndurConfig> {
        const searchPaths = [
            configPath,
            path.join(process.cwd(), 'andur.config.js'),
            path.join(process.cwd(), 'andur.config.ts'),
        ].filter(Boolean) as string[];

        for (const p of searchPaths) {
            if (fs.existsSync(p)) {
                try {
                    const fullPath = path.resolve(p);
                    let module;
                    if (p.endsWith('.js')) {
                        module = require(fullPath);
                    } else {
                        module = await import(`file://${fullPath}`);
                    }
                    const config = module.default || module.config || module;

                    // Inject environment variables if not present in config file
                    if (!config.jules) config.jules = {};
                    if (!config.jules.token) config.jules.token = process.env.ANDUR_JULES_API_TOKEN;

                    return validateConfig(config);
                } catch (error) {
                    console.error(`Failed to load config from ${p}:`, error);
                }
            }
        }

        throw new Error('Config file not found or invalid. Run "andur init" to create one.');
    }

    static buildQuery(config: AndurConfig): string {
        const baseQuery = config.logs.query || 'SELECT * FROM TransactionError';
        const since = config.logs.since ? ` SINCE ${config.logs.since}` : ' SINCE 1 day ago';
        const limit = config.logs.limit ? ` LIMIT ${config.logs.limit}` : ' LIMIT 10';
        return `${baseQuery}${since}${limit}`;
    }

    static generateDefaultConfig(data: {
        logProvider: string,
        aiProvider: string,
        model: string,
        repoProvider: string
    }): string {
        return `/** @type {import('./src/types').AndurConfig} */
module.exports = {
  logs: {
    provider: '${data.logProvider}',
    query: 'SELECT * FROM TransactionError',
    since: '1 day ago',
    limit: 10,
    options: {
      accountId: process.env.ANDUR_LOGS_ACCOUNT_ID,
      apiKey: process.env.ANDUR_LOGS_API_KEY,
    }
  },
  ai: {
    provider: '${data.aiProvider}',
    model: '${data.model}',
    options: {
      apiKey: process.env.ANDUR_AI_API_KEY,
    }
  },
  repo: {
    provider: '${data.repoProvider}',
    path: './',
    options: {}
  },
  jules: {
    token: process.env.ANDUR_JULES_API_TOKEN,
  }
};
`;
    }
}
