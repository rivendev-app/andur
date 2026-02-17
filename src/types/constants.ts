export const LOG_PROVIDERS = [
    { name: 'New Relic', value: 'new-relic' },
];

export const AI_PROVIDERS = [
    { name: 'OpenAI', value: 'openai' },
    { name: 'Google Gemini', value: 'gemini' },
    { name: 'Mock Analysis (Local Testing)', value: 'mock' },
];

export const MODELS: Record<string, { name: string, value: string }[]> = {
    openai: [
        { name: 'GPT-4 Omni (Recommended)', value: 'gpt-4o' },
        { name: 'GPT-4 Turbo', value: 'gpt-4-turbo' },
        { name: 'GPT-3.5 Turbo', value: 'gpt-3.5-turbo' },
    ],
    gemini: [
        { name: 'Gemini 2.5 Flash (Recommended)', value: 'gemini-2.5-flash' },
        { name: 'Gemini 2.5 Pro (Advanced Reasoning)', value: 'gemini-2.5-pro' },
        { name: 'Gemini 2.5 Flash-Lite', value: 'gemini-2.5-flash-lite' },
    ],
    mock: [
        { name: 'Mock Model', value: 'mock-model' },
    ]
};

export const REPO_PROVIDERS = [
    { name: 'Local Filesystem', value: 'local' },
];
