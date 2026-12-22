import { describe, it, expect } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const CLI_PATH = 'dist/cli/program.js';

async function runCli(args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await execFileAsync('node', [CLI_PATH, ...args]);
    return { code: 0, stdout, stderr };
  } catch (err: unknown) {
    const e = err as { code?: number; stdout?: string; stderr?: string };
    return {
      code: e.code ?? 1,
      stdout: e.stdout ?? '',
      stderr: e.stderr ?? '',
    };
  }
}

describe('CLI integration tests', () => {
  it('exits with code 1 when breaking changes are detected in v1.wasm vs v2.wasm', async () => {
    const res = await runCli([
      'diff',
      '--old',
      'tests/fixtures/v1.wasm',
      '--new',
      'tests/fixtures/v2.wasm',
      '--json',
    ]);
    expect(res.code).toBe(1);
    const parsed = JSON.parse(res.stdout);
    expect(parsed.summary.compatible).toBe(false);
    expect(parsed.summary.breaking).toBe(1);
  });

  it('exits with code 0 when upgrade is compatible (v1.wasm vs v2-compatible.wasm)', async () => {
    const res = await runCli([
      'diff',
      '--old',
      'tests/fixtures/v1.wasm',
      '--new',
      'tests/fixtures/v2-compatible.wasm',
      '--markdown',
    ]);
    expect(res.code).toBe(0);
    expect(res.stdout).toContain('✅ Compatible');
  });

  it('exits with code 2 when .wasm file does not exist', async () => {
    const res = await runCli([
      'diff',
      '--old',
      'tests/fixtures/missing.wasm',
      '--new',
      'tests/fixtures/v2.wasm',
    ]);
    expect(res.code).toBe(2);
    expect(res.stderr).toContain('Error:');
  });

  it('runs soroshield inspect --wasm --json and exits with code 0', async () => {
    const res = await runCli(['inspect', '--wasm', 'tests/fixtures/v1.wasm', '--json']);
    expect(res.code).toBe(0);
    const parsed = JSON.parse(res.stdout);
    expect(parsed.functions[0].name).toBe('transfer');
    expect(parsed.structs[0].name).toBe('Config');
  });
});
