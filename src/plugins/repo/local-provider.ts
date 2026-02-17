import { RepoProvider } from '../../types';
import * as fs from 'fs/promises';
import * as path from 'path';

export class LocalRepoProvider implements RepoProvider {
    name = 'local';

    constructor(private basePath: string = './') { }

    async getFileContent(filePath: string): Promise<string> {
        const fullPath = path.resolve(this.basePath, filePath);
        try {
            return await fs.readFile(fullPath, 'utf8');
        } catch (error) {
            console.warn(`Could not read file ${fullPath}:`, error);
            return '';
        }
    }

    async applyFix(filePath: string, diff: string): Promise<void> {
        // In MVP, we just log the fix or save it to a .fix file for safety
        const fullPath = path.resolve(this.basePath, filePath);
        const fixPath = `${fullPath}.fix`;
        console.log(`Applying fix to ${filePath} (saved to ${fixPath})`);
        await fs.writeFile(fixPath, diff);
    }
}
