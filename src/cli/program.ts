#!/usr/bin/env node
import { Command } from 'commander';
import { runDiffCommand } from './commands/diff.js';
import { runVerifyCommand } from './commands/verify.js';
import { runInspectCommand } from './commands/inspect.js';
import { SorobanNetwork } from '../parser/rpc-spec.js';

const program = new Command();

program
  .name('soroshield')
  .description('Soroban Contract Upgrade & Breaking-Change Linter')
  .version('0.1.0');

program
  .command('diff')
  .description('Compare two local Soroban .wasm contract specifications')
  .requiredOption('--old <path>', 'Path to the old/current .wasm file')
  .requiredOption('--new <path>', 'Path to the new .wasm file')
  .option('--config <path>', 'Path to .soroshieldrc.json config file')
  .option('--strict', 'Treat warnings as breaking changes (exit code 1)')
  .option('--json', 'Output machine-readable JSON')
  .option('--markdown', 'Output GitHub-flavored Markdown summary')
  .action(async (opts) => {
    try {
      const code = await runDiffCommand(opts);
      process.exit(code);
    } catch (err) {
      console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(2);
    }
  });

program
  .command('verify')
  .description('Verify a new .wasm build against a live on-chain Soroban contract')
  .requiredOption('--contract <id>', 'On-chain Soroban Contract ID (C...)')
  .requiredOption('--new <path>', 'Path to the new .wasm file')
  .option('--network <network>', 'Stellar network (testnet | mainnet)', 'testnet')
  .option('--rpc-url <url>', 'Custom Soroban RPC URL')
  .option('--config <path>', 'Path to .soroshieldrc.json config file')
  .option('--strict', 'Treat warnings as breaking changes (exit code 1)')
  .option('--json', 'Output machine-readable JSON')
  .option('--markdown', 'Output GitHub-flavored Markdown summary')
  .action(async (opts) => {
    try {
      const code = await runVerifyCommand({
        ...opts,
        network: opts.network as SorobanNetwork,
      });
      process.exit(code);
    } catch (err) {
      console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(2);
    }
  });

program
  .command('inspect')
  .description('Inspect and preview a Soroban contract specification')
  .option('--wasm <path>', 'Path to a local .wasm file')
  .option('--contract <id>', 'On-chain Soroban Contract ID (C...)')
  .option('--network <network>', 'Stellar network (testnet | mainnet)', 'testnet')
  .option('--rpc-url <url>', 'Custom Soroban RPC URL')
  .option('--json', 'Output machine-readable JSON')
  .action(async (opts) => {
    try {
      const code = await runInspectCommand({
        ...opts,
        network: opts.network as SorobanNetwork,
      });
      process.exit(code);
    } catch (err) {
      console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(2);
    }
  });

program.parse();
