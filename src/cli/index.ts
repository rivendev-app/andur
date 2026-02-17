import { Command } from 'commander';
import chalk from 'chalk';
import * as fs from 'fs';
import * as path from 'path';
import { ConfigLoader } from '../core/config-loader';
import { PluginLoader } from '../core/plugin-loader';
import { GroupingEngine } from '../core/grouping-engine';
import { AIEngine } from '../core/ai-engine';
import { NewRelicProvider } from '../plugins/logs/newrelic-provider';
import { MockAIProvider } from '../plugins/ai/mock-provider';
import { OpenAIProvider } from '../plugins/ai/openai-provider';
import { GeminiProvider } from '../plugins/ai/gemini-provider';
import { LocalRepoProvider } from '../plugins/repo/local-provider';
import { FixTracker } from '../utils/fix-tracker';

export function setupCLI() {
    const program = new Command();

    program
        .name('andur')
        .description('Transform production logs into code fixes')
        .version('0.1.0');

    program
        .command('init')
        .description('Initialize Andur configuration interactively')
        .action(async () => {
            const inquirer = require('inquirer');
            const { LOG_PROVIDERS, AI_PROVIDERS, MODELS, REPO_PROVIDERS } = require('../types/constants');

            console.log(chalk.blue('\n🗡️  Andur Initialization\n'));

            const answers = await inquirer.prompt([
                {
                    type: 'list',
                    name: 'logProvider',
                    message: 'Select your log provider:',
                    choices: LOG_PROVIDERS,
                },
                {
                    type: 'list',
                    name: 'aiProvider',
                    message: 'Select your AI provider:',
                    choices: AI_PROVIDERS,
                },
                {
                    type: 'list',
                    name: 'model',
                    message: (currAnswers: any) => `Select model for ${currAnswers.aiProvider}:`,
                    choices: (currAnswers: any) => MODELS[currAnswers.aiProvider],
                },
                {
                    type: 'list',
                    name: 'repoProvider',
                    message: 'Select your repo provider:',
                    choices: REPO_PROVIDERS,
                }
            ]);

            const configContent = ConfigLoader.generateDefaultConfig(answers);
            const configPath = path.join(process.cwd(), 'andur.config.js');

            if (fs.existsSync(configPath)) {
                console.error(chalk.red('andur.config.js already exists!'));
                return;
            }

            fs.writeFileSync(configPath, configContent);
            console.log(chalk.green(`\n✅ Created andur.config.js`));
            console.log(chalk.yellow('\nNext steps:'));
            console.log(`1. Set your environment variables:`);
            console.log(`   - ${chalk.cyan('ANDUR_LOGS_ACCOUNT_ID')}`);
            console.log(`   - ${chalk.cyan('ANDUR_LOGS_API_KEY')}`);
            console.log(`   - ${chalk.cyan('ANDUR_AI_API_KEY')}`);
            console.log(`2. Run ${chalk.cyan('andur analyze')} to start.\n`);
        });

    program
        .command('analyze')
        .description('Analyze recent logs and group errors')
        .option('--query <nrql>', 'Custom NRQL query')
        .action(async (options: { query?: string }) => {
            try {
                console.log(chalk.blue('Loading configuration...'));
                const config = await ConfigLoader.loadConfig();

                const plugins = new PluginLoader();
                plugins.registerLogProvider(new NewRelicProvider(config.logs.options as any));

                const provider = plugins.getLogProvider(config.logs.provider);

                const finalQuery = options.query || ConfigLoader.buildQuery(config);

                console.log(chalk.blue(`Fetching logs from ${provider.name}...`));
                console.debug(chalk.gray(`Query: ${finalQuery}`));
                const logs = await provider.fetchLogs({ query: finalQuery });

                console.log(chalk.blue(`Grouping ${logs.length} errors...`));
                const groups = GroupingEngine.group(logs, config.grouping?.strategy);

                console.log(chalk.green(`\nFound ${groups.length} error groups.\n`));

                // --- NEW: AI Insights ---
                console.log(chalk.blue('Generating AI insights...'));

                // Setup AI Provider for insights
                if (config.ai.provider === 'openai') {
                    plugins.registerAIProvider(new OpenAIProvider({
                        apiKey: config.ai.options.apiKey,
                        model: config.ai.model
                    }));
                } else if (config.ai.provider === 'gemini') {
                    plugins.registerAIProvider(new GeminiProvider({
                        apiKey: config.ai.options.apiKey,
                        model: config.ai.model
                    }));
                } else {
                    plugins.registerAIProvider(new MockAIProvider());
                }

                const aiProvider = plugins.getAIProvider(config.ai.provider);
                const aiEngine = new AIEngine(aiProvider);

                const insights = await aiEngine.getInsights(groups);

                // Record usage
                if (insights.usage) {
                    const { UsageTracker: Tracker } = require('../utils/usage-tracker');
                    Tracker.record(config.ai.provider, config.ai.model, insights.usage.inputTokens, insights.usage.outputTokens);
                }

                console.log(chalk.bold('AI Summary:'));
                console.log(chalk.white(insights.summary));

                console.log(chalk.bold('\nCategorization:'));
                insights.categories.forEach(cat => {
                    console.log(`- ${chalk.cyan(cat.name)}: ${cat.count} groups`);
                });

                console.log(chalk.bold('\nDetailed Groups:'));
                groups.forEach(g => {
                    console.log(`${chalk.yellow(g.hash)}: ${g.representativeError.message} (${g.count} occurrences)`);
                });
            } catch (error: any) {
                console.error(chalk.red('Error:'), error.message);
            }
        });

    program
        .command('jules-fix')
        .alias('fix')
        .description('Request Jules to generate a fix for a specific error group')
        .argument('[hash]', 'Error group hash to fix')
        .option('-a, --all', 'Send all detected error groups to Jules for fixing')
        .action(async (hash?: string, options?: { all?: boolean }) => {
            try {
                const config = await ConfigLoader.loadConfig();
                const plugins = new PluginLoader();
                const inquirer = require('inquirer');

                plugins.registerLogProvider(new NewRelicProvider(config.logs.options as any));

                // Register the correct AI provider based on config
                if (config.ai.provider === 'openai') {
                    plugins.registerAIProvider(new OpenAIProvider({
                        apiKey: config.ai.options.apiKey,
                        model: config.ai.model
                    }));
                } else if (config.ai.provider === 'gemini') {
                    plugins.registerAIProvider(new GeminiProvider({
                        apiKey: config.ai.options.apiKey,
                        model: config.ai.model
                    }));
                } else {
                    plugins.registerAIProvider(new MockAIProvider());
                }

                plugins.registerRepoProvider(new LocalRepoProvider(config.repo.path));

                const logProvider = plugins.getLogProvider(config.logs.provider);
                const aiProvider = plugins.getAIProvider(config.ai.provider);
                const repoProvider = plugins.getRepoProvider(config.repo.provider);

                console.log(chalk.blue('Fetching error details...'));
                const query = ConfigLoader.buildQuery(config);
                const logs = await logProvider.fetchLogs({ query });
                const totalErrorCount = logs.length;
                const groups = GroupingEngine.group(logs, config.grouping?.strategy);

                let targetGroups: any[] = [];

                if (hash) {
                    const group = groups.find(g => g.hash === hash);
                    if (!group) {
                        console.error(chalk.red(`Error group ${hash} not found.`));
                        return;
                    }
                    targetGroups = [group];
                } else if (options?.all) {
                    targetGroups = groups.filter(g => !FixTracker.isHandled(g.hash));
                    if (targetGroups.length === 0) {
                        console.log(chalk.green('\n✅ All error groups have already been handled by Jules.'));
                        return;
                    }
                    console.log(chalk.blue(`\nProcessing ${targetGroups.length} unhandled error groups...`));
                } else {
                    const { selectedHash } = await inquirer.prompt([
                        {
                            type: 'list',
                            name: 'selectedHash',
                            message: 'Select an error group for Jules to fix:',
                            loop: false,
                            choices: groups.map(g => {
                                const impact = ((g.count / totalErrorCount) * 100).toFixed(1);
                                const isHandled = FixTracker.isHandled(g.hash);
                                const prefix = isHandled ? chalk.green('[JULES] ') : '';
                                return {
                                    name: `${prefix}${chalk.yellow(g.hash)}: ${g.representativeError.message} (${g.count} logs - ${impact}%)`,
                                    value: g.hash
                                };
                            })
                        }
                    ]);
                    targetGroups = [groups.find(g => g.hash === selectedHash)];
                }

                // Prepare Jules Handover context (prompt once if multiple)
                let selectedSource: string | undefined;
                let selectedBranch: string | undefined;

                if (config.jules && config.jules.token) {
                    const { JulesProvider } = require('../plugins/jules/jules-provider');
                    const julesSvc = new JulesProvider(config.jules.token);
                    console.log(chalk.blue('\nBridge: Connecting to Jules Service...'));

                    try {
                        const sources = await julesSvc.listSources();
                        if (sources.length === 0) {
                            console.warn(chalk.yellow('Warning: No Jules sources found. Automated handover skipped.'));
                        } else {
                            const sourceAnswer = await inquirer.prompt([
                                {
                                    type: 'list',
                                    name: 'selectedSource',
                                    message: 'Select the Jules source for this handover:',
                                    loop: false,
                                    choices: sources.map((s: any) => ({
                                        name: s.id,
                                        value: s.name
                                    }))
                                }
                            ]);
                            selectedSource = sourceAnswer.selectedSource;

                            const branchAnswer = await inquirer.prompt([
                                {
                                    type: 'input',
                                    name: 'selectedBranch',
                                    message: 'Enter the target branch for Jules to fix:',
                                    default: config.repo.branch || 'main'
                                }
                            ]);
                            selectedBranch = branchAnswer.selectedBranch;
                        }
                    } catch (e: any) {
                        console.error(chalk.red('\nFailed to connect to Jules Service:'), e.message);
                    }
                }

                const aiEngine = new AIEngine(aiProvider);
                const { JulesProvider } = require('../plugins/jules/jules-provider');
                const jules = (config.jules && config.jules.token) ? new JulesProvider(config.jules.token) : null;

                for (const group of targetGroups) {
                    const impactPercentage = ((group.count / totalErrorCount) * 100).toFixed(1);
                    console.log(chalk.magenta.bold(`\n--- Processing Group: ${group.hash} ---`));

                    console.log(chalk.blue('Scouting and analyzing...'));
                    const result = await aiEngine.analyze(group, {});

                    if (result.usage) {
                        const { UsageTracker: Tracker } = require('../utils/usage-tracker');
                        Tracker.record(config.ai.provider, config.ai.model, result.usage.inputTokens, result.usage.outputTokens);
                    }

                    console.log(chalk.green('\nInsights Summary: ') + result.explanation.substring(0, 150) + '...');

                    if (jules && selectedSource && selectedBranch) {
                        const handoverPrompt = `
JULES HANDOVER REPORT
=====================
Error Hash: ${group.hash}
Impact: ${group.count} occurrences (${impactPercentage}%)
Message: ${group.representativeError.message}

Screener Insights:
${result.explanation}

Direction:
${result.suggestedFix}
                        `.trim();

                        console.log(chalk.blue('Submitting to Jules...'));
                        try {
                            const session = await jules.createSession(
                                selectedSource,
                                handoverPrompt,
                                `Fix: ${group.representativeError.message}`,
                                selectedBranch
                            );
                            console.log(chalk.green(`✅ Session created: ${session.id}`));
                            FixTracker.markAsHandled(group.hash);
                        } catch (e: any) {
                            console.error(chalk.red(`❌ Failed to submit ${group.hash}:`), e.message);
                        }
                    } else {
                        console.log(chalk.cyan('\nFix Direction: ') + result.suggestedFix.substring(0, 150) + '...');
                        console.log(chalk.yellow('Note: Automated handover skipped (Service not configured or selection cancelled).'));
                    }
                }

                console.log(chalk.magenta.bold('\n=================================================='));
                console.log(chalk.white('      Handover cycle complete. Jules is active.    '));
                console.log(chalk.magenta.bold('==================================================\n'));

            } catch (error: any) {
                console.error(chalk.red('Error:'), error.message);
            }
        });

    program
        .command('usage-details')
        .description('Show AI token usage and estimated costs')
        .action(async () => {
            const { UsageTracker } = require('../utils/usage-tracker');
            const { PRICING, COST_DISCLAIMER } = require('../utils/pricing');

            const usage = UsageTracker.load();

            if (Object.keys(usage).length === 0) {
                console.log(chalk.yellow('\nNo usage data found yet. Run "andur fix" to start tracking.\n'));
                return;
            }

            console.log(chalk.blue('\n📊 Andur Usage & Cost Estimation\n'));

            let totalCost = 0;

            for (const [provider, models] of Object.entries(usage)) {
                console.log(chalk.bold(`${provider.toUpperCase()}:`));
                const modelEntries = Object.entries(models as Record<string, any>);
                for (const [model, stats] of modelEntries) {
                    const pricing = PRICING[model] || { input: 0, output: 0 };
                    const inputTokens = (stats as any).inputTokens || 0;
                    const outputTokens = (stats as any).outputTokens || 0;

                    const inputCost = (inputTokens / 1_000_000) * pricing.input;
                    const outputCost = (outputTokens / 1_000_000) * pricing.output;
                    const modelTotal = inputCost + outputCost;

                    totalCost += modelTotal;

                    console.log(`  - ${chalk.cyan(model)}:`);
                    console.log(`    Tokens: ${inputTokens.toLocaleString()} in / ${outputTokens.toLocaleString()} out`);
                    console.log(`    Estimated Cost: ${chalk.green('$' + modelTotal.toFixed(4))}`);
                }
                console.log('');
            }

            console.log(chalk.bold(`TOTAL ESTIMATED COST: ${chalk.green('$' + totalCost.toFixed(4))}`));
            console.log(chalk.gray(`\n${COST_DISCLAIMER}\n`));
        });

    program.parse(process.argv);
}
