import { extractSpecFromWasmFile } from '../../parser/wasm-spec.js';
import { fetchSpecFromRpc, SorobanNetwork } from '../../parser/rpc-spec.js';
import { loadConfig } from '../../config/loader.js';
import { diffSpecs } from '../../diff/spec-differ.js';
import { formatTerminalReport } from '../../formatters/terminal.js';
import { formatJsonReport } from '../../formatters/json.js';
import { formatMarkdownReport } from '../../formatters/markdown.js';

export interface VerifyCommandOptions {
  contract: string;
  new: string;
  network?: SorobanNetwork;
  rpcUrl?: string;
  config?: string;
  strict?: boolean;
  json?: boolean;
  markdown?: boolean;
}

export async function runVerifyCommand(options: VerifyCommandOptions): Promise<number> {
  const [oldEntries, newEntries, config] = await Promise.all([
    fetchSpecFromRpc({
      contractId: options.contract,
      network: options.network ?? 'testnet',
      rpcUrl: options.rpcUrl,
    }),
    extractSpecFromWasmFile(options.new),
    loadConfig(options.config),
  ]);

  const report = diffSpecs(oldEntries, newEntries, {
    oldSource: `${options.contract} (${options.network ?? 'testnet'})`,
    newSource: options.new,
    strict: options.strict,
    config,
  });

  if (options.json) {
    console.log(formatJsonReport(report));
  } else if (options.markdown) {
    console.log(formatMarkdownReport(report));
  } else {
    console.log(formatTerminalReport(report));
  }

  return report.summary.compatible ? 0 : 1;
}
