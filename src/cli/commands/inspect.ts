import { extractSpecFromWasmFile } from '../../parser/wasm-spec.js';
import { fetchSpecFromRpc, SorobanNetwork } from '../../parser/rpc-spec.js';
import { normalizeSpecEntries } from '../../parser/types.js';
import { formatSpecType } from '../../diff/type-formatter.js';
import chalk from 'chalk';

export interface InspectCommandOptions {
  wasm?: string;
  contract?: string;
  network?: SorobanNetwork;
  rpcUrl?: string;
  json?: boolean;
}

export async function runInspectCommand(options: InspectCommandOptions): Promise<number> {
  if (!options.wasm && !options.contract) {
    throw new Error('Either --wasm <path> or --contract <id> must be provided.');
  }

  const entries = options.wasm
    ? await extractSpecFromWasmFile(options.wasm)
    : await fetchSpecFromRpc({
        contractId: options.contract!,
        network: options.network ?? 'testnet',
        rpcUrl: options.rpcUrl,
      });

  const spec = normalizeSpecEntries(entries);

  if (options.json) {
    const payload = {
      source: options.wasm ?? `${options.contract} (${options.network ?? 'testnet'})`,
      functions: Array.from(spec.functions.values()).map((fn) => ({
        name: fn.name().toString(),
        inputs: fn.inputs().map((i) => ({
          name: i.name().toString(),
          type: formatSpecType(i.type()),
        })),
        outputs: fn.outputs().map(formatSpecType),
      })),
      structs: Array.from(spec.structs.values()).map((st) => ({
        name: st.name().toString(),
        fields: st.fields().map((f) => ({
          name: f.name().toString(),
          type: formatSpecType(f.type()),
        })),
      })),
      enums: Array.from(spec.enums.values()).map((en) => ({
        name: en.name().toString(),
        cases: en.cases().map((c) => ({ name: c.name().toString(), value: c.value() })),
      })),
      unions: Array.from(spec.unions.keys()),
      errorEnums: Array.from(spec.errorEnums.values()).map((er) => ({
        name: er.name().toString(),
        cases: er.cases().map((c) => ({ name: c.name().toString(), value: c.value() })),
      })),
    };
    console.log(JSON.stringify(payload, null, 2));
    return 0;
  }

  console.log('');
  console.log(
    chalk.bold.cyan(
      `SoroShield Inspect — ${options.wasm ?? `${options.contract} (${options.network ?? 'testnet'})`}`
    )
  );
  console.log('');

  console.log(chalk.bold(`Functions (${spec.functions.size}):`));
  for (const fn of spec.functions.values()) {
    const args = fn
      .inputs()
      .map((i) => `${i.name().toString()}: ${formatSpecType(i.type())}`)
      .join(', ');
    const ret = fn.outputs().length > 0 ? fn.outputs().map(formatSpecType).join(', ') : 'void';
    console.log(`  • ${chalk.green(fn.name().toString())}(${args}) -> ${ret}`);
  }

  if (spec.structs.size > 0) {
    console.log(chalk.bold(`\nStructs (${spec.structs.size}):`));
    for (const st of spec.structs.values()) {
      const fields = st
        .fields()
        .map((f) => `${f.name().toString()}: ${formatSpecType(f.type())}`)
        .join(', ');
      console.log(`  • ${chalk.yellow(st.name().toString())} { ${fields} }`);
    }
  }

  if (spec.enums.size > 0) {
    console.log(chalk.bold(`\nEnums (${spec.enums.size}):`));
    for (const en of spec.enums.values()) {
      const cases = en.cases().map((c) => `${c.name().toString()}=${c.value()}`).join(', ');
      console.log(`  • ${chalk.magenta(en.name().toString())} { ${cases} }`);
    }
  }

  if (spec.errorEnums.size > 0) {
    console.log(chalk.bold(`\nError Enums (${spec.errorEnums.size}):`));
    for (const er of spec.errorEnums.values()) {
      const cases = er.cases().map((c) => `${c.name().toString()}=${c.value()}`).join(', ');
      console.log(`  • ${chalk.red(er.name().toString())} { ${cases} }`);
    }
  }

  console.log('');
  return 0;
}
