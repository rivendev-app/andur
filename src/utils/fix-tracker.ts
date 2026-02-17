import * as fs from 'fs';
import * as path from 'path';

export class FixTracker {
    private static filePath = path.join(process.cwd(), '.andur-fixes.json');

    private static load(): string[] {
        if (!fs.existsSync(this.filePath)) {
            return [];
        }
        try {
            return JSON.parse(fs.readFileSync(this.filePath, 'utf-8'));
        } catch {
            return [];
        }
    }

    static isHandled(hash: string): boolean {
        const handled = this.load();
        return handled.includes(hash);
    }

    static markAsHandled(hash: string) {
        const handled = this.load();
        if (!handled.includes(hash)) {
            handled.push(hash);
            fs.writeFileSync(this.filePath, JSON.stringify(handled, null, 2));
        }
    }
}
