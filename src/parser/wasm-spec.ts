import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { xdr } from '@stellar/stellar-sdk';

const require = createRequire(import.meta.url);
const { XdrReader } = require('@stellar/js-xdr') as {
  XdrReader: new (buf: Buffer) => { eof: boolean };
};

const SPEC_SECTION_NAME = 'contractspecv0';

/**
 * Extracts and decodes all `xdr.ScSpecEntry` records from a compiled Soroban `.wasm` buffer.
 */
export async function extractSpecFromWasmBuffer(wasmBytes: Uint8Array): Promise<xdr.ScSpecEntry[]> {
  let module: WebAssembly.Module;
  try {
    module = await WebAssembly.compile(wasmBytes as BufferSource);
  } catch (err) {
    throw new Error(
      `Invalid WebAssembly binary: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  const sections = WebAssembly.Module.customSections(module, SPEC_SECTION_NAME);
  if (sections.length === 0) {
    throw new Error(
      `Missing '${SPEC_SECTION_NAME}' custom section in Wasm binary. Ensure the contract was compiled with Soroban spec metadata.`
    );
  }

  const entries: xdr.ScSpecEntry[] = [];
  for (const section of sections) {
    const reader = new XdrReader(Buffer.from(section));
    while (!reader.eof) {
      entries.push(xdr.ScSpecEntry.read(reader as unknown as Buffer));
    }
  }

  return entries;
}

/**
 * Reads a local `.wasm` file and extracts its `xdr.ScSpecEntry[]` specification.
 */
export async function extractSpecFromWasmFile(filePath: string): Promise<xdr.ScSpecEntry[]> {
  const bytes = await readFile(filePath);
  return extractSpecFromWasmBuffer(bytes);
}
