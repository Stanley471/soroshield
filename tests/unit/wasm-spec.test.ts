import { describe, it, expect } from 'vitest';
import { xdr } from '@stellar/stellar-sdk';
import { extractSpecFromWasmBuffer } from '../../src/parser/wasm-spec.js';

function encodeVarUint(n: number): number[] {
  const bytes: number[] = [];
  let val = n;
  do {
    let byte = val & 0x7f;
    val >>>= 7;
    if (val !== 0) byte |= 0x80;
    bytes.push(byte);
  } while (val !== 0);
  return bytes;
}

/**
 * Builds a minimal valid WebAssembly binary with a `contractspecv0` custom section.
 */
function buildWasmWithSpec(entries: xdr.ScSpecEntry[]): Uint8Array {
  const magicAndVersion = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];
  if (entries.length === 0) {
    return new Uint8Array(magicAndVersion);
  }

  const sectionName = Buffer.from('contractspecv0', 'utf8');
  const specPayload = Buffer.concat(entries.map((e) => e.toXDR()));
  const sectionBody = Buffer.concat([
    Buffer.from(encodeVarUint(sectionName.length)),
    sectionName,
    specPayload,
  ]);

  const customSection = Buffer.concat([
    Buffer.from([0x00]), // custom section id
    Buffer.from(encodeVarUint(sectionBody.length)),
    sectionBody,
  ]);

  return new Uint8Array([...magicAndVersion, ...customSection]);
}

describe('extractSpecFromWasmBuffer', () => {
  it('extracts ScSpecEntry records from a valid contractspecv0 custom section', async () => {
    const fnEntry = xdr.ScSpecEntry.scSpecEntryFunctionV0(
      new xdr.ScSpecFunctionV0({
        doc: '',
        name: 'hello',
        inputs: [
          new xdr.ScSpecFunctionInputV0({
            doc: '',
            name: 'to',
            type: xdr.ScSpecTypeDef.scSpecTypeSymbol(),
          }),
        ],
        outputs: [xdr.ScSpecTypeDef.scSpecTypeSymbol()],
      })
    );

    const wasm = buildWasmWithSpec([fnEntry]);
    const parsed = await extractSpecFromWasmBuffer(wasm);

    expect(parsed).toHaveLength(1);
    expect(parsed[0].switch().name).toBe('scSpecEntryFunctionV0');
    expect(parsed[0].functionV0().name().toString()).toBe('hello');
  });

  it('throws on invalid Wasm binary', async () => {
    await expect(extractSpecFromWasmBuffer(new Uint8Array([1, 2, 3]))).rejects.toThrow(
      /Invalid WebAssembly binary/
    );
  });

  it('throws when contractspecv0 section is missing', async () => {
    const wasmWithoutSpec = buildWasmWithSpec([]);
    await expect(extractSpecFromWasmBuffer(wasmWithoutSpec)).rejects.toThrow(
      /Missing 'contractspecv0' custom section/
    );
  });
});
