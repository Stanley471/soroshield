import { describe, it, expect } from 'vitest';
import { xdr } from '@stellar/stellar-sdk';
import { diffSpecs } from '../../src/diff/spec-differ.js';

function makeFn(
  name: string,
  inputs: Array<{ name: string; type: xdr.ScSpecTypeDef }>,
  outputs: xdr.ScSpecTypeDef[] = []
): xdr.ScSpecEntry {
  return xdr.ScSpecEntry.scSpecEntryFunctionV0(
    new xdr.ScSpecFunctionV0({
      doc: '',
      name,
      inputs: inputs.map(
        (i) => new xdr.ScSpecFunctionInputV0({ doc: '', name: i.name, type: i.type })
      ),
      outputs,
    })
  );
}

function makeStruct(
  name: string,
  fields: Array<{ name: string; type: xdr.ScSpecTypeDef }>
): xdr.ScSpecEntry {
  return xdr.ScSpecEntry.scSpecEntryUdtStructV0(
    new xdr.ScSpecUdtStructV0({
      doc: '',
      lib: '',
      name,
      fields: fields.map(
        (f) => new xdr.ScSpecUdtStructFieldV0({ doc: '', name: f.name, type: f.type })
      ),
    })
  );
}

function makeErrorEnum(
  name: string,
  cases: Array<{ name: string; value: number }>
): xdr.ScSpecEntry {
  return xdr.ScSpecEntry.scSpecEntryUdtErrorEnumV0(
    new xdr.ScSpecUdtErrorEnumV0({
      doc: '',
      lib: '',
      name,
      cases: cases.map(
        (c) => new xdr.ScSpecUdtErrorEnumCaseV0({ doc: '', name: c.name, value: c.value })
      ),
    })
  );
}

describe('diffSpecs', () => {
  it('detects breaking function parameter type changes and non-breaking additions', () => {
    const oldSpec = [
      makeFn('transfer', [{ name: 'amount', type: xdr.ScSpecTypeDef.scSpecTypeU32() }]),
    ];
    const newSpec = [
      makeFn('transfer', [{ name: 'amount', type: xdr.ScSpecTypeDef.scSpecTypeU64() }]),
      makeFn('version', [], [xdr.ScSpecTypeDef.scSpecTypeU32()]),
    ];

    const report = diffSpecs(oldSpec, newSpec, { oldSource: 'v1.wasm', newSource: 'v2.wasm' });

    expect(report.summary.breaking).toBe(1);
    expect(report.summary.nonBreaking).toBe(1);
    expect(report.summary.compatible).toBe(false);
    expect(report.findings[0].id).toBe('FUNC_PARAM_TYPE_CHANGED');
    expect(report.findings[1].id).toBe('FUNC_ADDED');
  });

  it('treats parameter renames as WARNING and fails only in --strict mode', () => {
    const oldSpec = [
      makeFn('mint', [{ name: 'to', type: xdr.ScSpecTypeDef.scSpecTypeAddress() }]),
    ];
    const newSpec = [
      makeFn('mint', [{ name: 'recipient', type: xdr.ScSpecTypeDef.scSpecTypeAddress() }]),
    ];

    const normal = diffSpecs(oldSpec, newSpec, { oldSource: 'v1.wasm', newSource: 'v2.wasm' });
    expect(normal.summary.warnings).toBe(1);
    expect(normal.summary.compatible).toBe(true);

    const strict = diffSpecs(oldSpec, newSpec, {
      oldSource: 'v1.wasm',
      newSource: 'v2.wasm',
      strict: true,
    });
    expect(strict.summary.compatible).toBe(false);
  });

  it('detects struct field reordering as BREAKING', () => {
    const oldSpec = [
      makeStruct('Config', [
        { name: 'admin', type: xdr.ScSpecTypeDef.scSpecTypeAddress() },
        { name: 'fee', type: xdr.ScSpecTypeDef.scSpecTypeU32() },
      ]),
    ];
    const newSpec = [
      makeStruct('Config', [
        { name: 'fee', type: xdr.ScSpecTypeDef.scSpecTypeU32() },
        { name: 'admin', type: xdr.ScSpecTypeDef.scSpecTypeAddress() },
      ]),
    ];

    const report = diffSpecs(oldSpec, newSpec, { oldSource: 'v1.wasm', newSource: 'v2.wasm' });
    expect(report.summary.breaking).toBe(2);
    expect(report.findings.every((f) => f.id === 'STRUCT_FIELD_REORDERED')).toBe(true);
  });

  it('detects renumbered error codes as BREAKING and appended codes as NON_BREAKING', () => {
    const oldSpec = [makeErrorEnum('Error', [{ name: 'Unauthorized', value: 1 }])];
    const newSpec = [
      makeErrorEnum('Error', [
        { name: 'Unauthorized', value: 2 },
        { name: 'Paused', value: 3 },
      ]),
    ];

    const report = diffSpecs(oldSpec, newSpec, { oldSource: 'v1.wasm', newSource: 'v2.wasm' });
    expect(report.summary.breaking).toBe(1);
    expect(report.summary.nonBreaking).toBe(2); // code 2 added + code 3 added
    expect(report.summary.compatible).toBe(false);
  });
});
