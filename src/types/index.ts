export interface ErrorEntry {
  id: string;
  timestamp: string;
  message: string;
  stackTrace?: string;
  metadata?: Record<string, any>;
  groupHash?: string;
}

export interface ErrorGroup {
  hash: string;
  errors: ErrorEntry[];
  representativeError: ErrorEntry;
  count: number;
}

export interface AIAnalysisResult {
  explanation: string;
  suggestedFix: string;
  filesToModify: string[];
  confidence: number;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

export interface LogProvider {
  name: string;
  fetchLogs(config: any): Promise<ErrorEntry[]>;
}

export interface AIInsights {
  summary: string;
  categories: { name: string, count: number }[];
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

export interface AIProvider {
  name: string;
  analyzeError(errorGroup: ErrorGroup, context: string): Promise<AIAnalysisResult>;
  generateInsights(groups: ErrorGroup[]): Promise<AIInsights>;
}

export interface RepoProvider {
  name: string;
  getFileContent(path: string): Promise<string>;
  applyFix(path: string, diff: string): Promise<void>;
  createPullRequest?(title: string, branch: string, body: string): Promise<string>;
}

export interface AndurConfig {
  logs: {
    provider: string;
    options: Record<string, any>;
    query?: string;
    since?: string;
    limit?: number;
  };
  ai: {
    provider: string;
    model: string;
    options: Record<string, any>;
  };
  repo: {
    provider: string;
    path: string;
    branch?: string;
    options: Record<string, any>;
  };
  grouping?: {
    strategy: 'message' | 'stacktrace' | 'auto';
  };
  jules?: {
    token: string;
  };
}

export interface PluginManifest {
  name: string;
  type: 'log' | 'ai' | 'repo';
  handler: any;
}
