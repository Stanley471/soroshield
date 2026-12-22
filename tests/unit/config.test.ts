import { describe, it, expect } from 'vitest';
import { xdr } from '@stellar/stellar-sdk';
import { diffSpecs } from '../../src/diff/spec-differ.js';
import { loadConfig } from '../../src/config/loader.js';

describe('.soroshieldrc.json config & overrides', () => {
  it('returns empty config when no .soroshieldrc.json exists', async () => {
    const cfg = await loadConfig();
    expect(cfg).toEqual({});
  });

  it('throws when explicit --config path does not exist', async () => {
    await expect(loadConfig('non-existent-config.json')).rejects.toThrow(/Config file not found/);
  });

  it('filters ignored functions and applies ruleOverrides', () => {
    const oldSpec = [
      xdr.ScSpecEntry.scSpecEntryFunctionV0(
        new xdr.ScSpecFunctionV0({
          doc: '',
          name: 'internal_debug',
          inputs: [],
          outputs: [],
        })
      ),
      xdr.ScSpecEntry.scSpecEntryFunctionV0(
        new xdr.ScSpecFunctionV0({
          doc: '',
          name: 'mint',
          inputs: [
            new xdr.ScSpecFunctionInputV0({
              doc: '',
              name: 'to',
              type: xdr.ScSpecTypeDef.scSpecTypeAddress(),
            }),
          ],
          outputs: [],
        })
      ),
    ];

    const newSpec = [
      xdr.ScSpecEntry.scSpecEntryFunctionV0(
        new xdr.ScSpecFunctionV0({
          doc: '',
          name: 'mint',
          inputs: [
            new xdr.ScSpecFunctionInputV0({
              doc: '',
              name: 'recipient',
              type: xdr.ScSpecTypeDef.scSpecTypeAddress(),
            }),
          ],
          outputs: [],
        })
      ),
    ];

    const report = diffSpecs(oldSpec, newSpec, {
      oldSource: 'v1.wasm',
      newSource: 'v2.wasm',
      config: {
        ignoreFunctions: ['internal_debug'],
        ruleOverrides: { FUNC_PARAM_RENAMED: 'NON_BREAKING' },
      },
    });

    expect(report.findings).toHaveLength(1);
    expect(report.findings[0].severity).toBe('NON_BREAKING');
    expect(report.summary.compatible).toBe(true);
  });
});
