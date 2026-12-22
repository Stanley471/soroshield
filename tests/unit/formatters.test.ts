import { describe, it, expect } from 'vitest';
import { formatJsonReport } from '../../src/formatters/json.js';
import { formatMarkdownReport } from '../../src/formatters/markdown.js';
import { DiffReport } from '../../src/diff/types.js';

const sampleReport: DiffReport = {
  oldSource: 'v1.wasm',
  newSource: 'v2.wasm',
  findings: [
    {
      id: 'FUNC_REMOVED',
      severity: 'BREAKING',
      category: 'FUNCTION',
      target: 'legacy_fn',
      message: "Public function 'legacy_fn' was removed.",
    },
  ],
  summary: {
    breaking: 1,
    warnings: 0,
    nonBreaking: 0,
    compatible: false,
  },
  timestamp: '2026-12-22T00:00:00.000Z',
};

describe('formatters', () => {
  it('formats valid JSON output', () => {
    const json = formatJsonReport(sampleReport);
    const parsed = JSON.parse(json);
    expect(parsed.summary.compatible).toBe(false);
    expect(parsed.findings).toHaveLength(1);
  });

  it('formats Markdown PR summary table', () => {
    const md = formatMarkdownReport(sampleReport);
    expect(md).toContain('SoroShield Compatibility Report: ❌ Incompatible');
    expect(md).toContain('| 🔴 BREAKING | FUNCTION | `legacy_fn` |');
  });
});
