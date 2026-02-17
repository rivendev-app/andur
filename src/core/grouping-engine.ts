import { ErrorEntry, ErrorGroup } from '../types';
import * as crypto from 'crypto';

export class GroupingEngine {
    static group(errors: ErrorEntry[], strategy: 'message' | 'stacktrace' | 'auto' = 'auto'): ErrorGroup[] {
        const groups: Map<string, ErrorEntry[]> = new Map();

        for (const error of errors) {
            let hash = '';
            if (strategy === 'message' || (strategy === 'auto' && !error.stackTrace)) {
                hash = this.hashString(error.message);
            } else {
                // Simple hash of first few lines of stack trace to avoid grouping variants of same error
                const stackLines = error.stackTrace?.split('\n').slice(0, 3).join('\n') || error.message;
                hash = this.hashString(stackLines);
            }

            const existing = groups.get(hash) || [];
            groups.set(hash, [...existing, error]);
        }

        return Array.from(groups.entries()).map(([hash, errors]) => ({
            hash,
            errors,
            representativeError: errors[0],
            count: errors.length,
        }));
    }

    private static hashString(str: string): string {
        return crypto.createHash('md5').update(str).digest('hex').substring(0, 8);
    }
}
