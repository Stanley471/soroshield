#!/usr/bin/env node
export { extractSpecFromWasmBuffer, extractSpecFromWasmFile } from './parser/wasm-spec.js';
export { fetchSpecFromRpc, type FetchRpcSpecOptions, type SorobanNetwork } from './parser/rpc-spec.js';
export { normalizeSpecEntries, type ContractSpecMap } from './parser/types.js';
export { diffSpecs, type DiffOptions } from './diff/spec-differ.js';
export { formatSpecType, areSpecTypesEqual } from './diff/type-formatter.js';
export type { Severity, SpecCategory, DiffFinding, DiffSummary, DiffReport } from './diff/types.js';
export { formatTerminalReport } from './formatters/terminal.js';
export { formatJsonReport } from './formatters/json.js';
export { formatMarkdownReport } from './formatters/markdown.js';
import './cli/program.js';
