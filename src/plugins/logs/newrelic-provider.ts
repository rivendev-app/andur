import { LogProvider, ErrorEntry } from '../../types';
import axios from 'axios';
import chalk from 'chalk';

export interface NewRelicOptions {
    accountId: string;
    apiKey: string;
    region?: 'US' | 'EU';
}

export class NewRelicProvider implements LogProvider {
    name = 'new-relic';

    constructor(private options: NewRelicOptions) { }

    async fetchLogs(config: { query: string }): Promise<ErrorEntry[]> {
        const endpoint = this.options.region === 'EU'
            ? 'https://api.eu.newrelic.com/graphql'
            : 'https://api.newrelic.com/graphql';

        const graphqlQuery = {
            query: `{
        actor {
          account(id: ${this.options.accountId}) {
            nrql(query: "${config.query}") {
              results
            }
          }
        }
      }`
        };

        try {
            // For MVP testing, if no API key is provided, return mock data
            if (!this.options.apiKey || this.options.apiKey === 'MOCK' || !this.options.accountId) {
                console.warn('\n⚠️  No New Relic credentials found. Falling back to MOCK logs.');
                console.warn('   Ensure ANDUR_LOGS_ACCOUNT_ID and ANDUR_LOGS_API_KEY are set.\n');
                return this.getMockLogs();
            }

            const response = await axios.post(endpoint, graphqlQuery, {
                headers: {
                    'Api-Key': this.options.apiKey,
                    'Content-Type': 'application/json',
                }
            });

            const results = response.data.data.actor.account.nrql.results;

            if (results.length > 0 && (!results[0]['errorMessage'] && !results[0]['message'])) {
                console.debug(chalk.gray(`\nDEBUG: New Relic result keys: ${Object.keys(results[0]).join(', ')}`));
            }

            return results.map((r: any) => ({
                id: r.id || Math.random().toString(36).substring(7),
                timestamp: r.timestamp || new Date().toISOString(),
                message: r['error.message'] || r['errorMessage'] || r['message'] || 'Unknown Error',
                stackTrace: r['error.stack'] || r['stackTrace'] || r['error.stack'] || '',
                metadata: r,
            }));
        } catch (error) {
            console.error('New Relic API Error:', error);
            throw new Error('Failed to fetch logs from New Relic');
        }
    }

    private getMockLogs(): ErrorEntry[] {
        return [
            {
                id: '1',
                timestamp: new Date().toISOString(),
                message: 'TypeError: Cannot read property "id" of undefined',
                stackTrace: 'at UserProfile.render (src/components/UserProfile.tsx:42:15)\nat Object.render (node_modules/react-dom/cjs/react-dom.development.js:260:10)',
                metadata: { container: 'web-app' }
            },
            {
                id: '2',
                timestamp: new Date().toISOString(),
                message: 'TypeError: Cannot read property "id" of undefined',
                stackTrace: 'at UserProfile.render (src/components/UserProfile.tsx:42:15)',
                metadata: { container: 'web-app' }
            },
            {
                id: '3',
                timestamp: new Date().toISOString(),
                message: 'ConnectionTimeoutError: Database connection failed',
                stackTrace: 'at Database.connect (src/db/client.ts:12:30)',
                metadata: { container: 'api-server' }
            }
        ];
    }
}
