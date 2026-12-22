import { DiffReport } from '../diff/types.js';

/**
 * Formats a `DiffReport` as pretty-printed JSON.
 */
export function formatJsonReport(report: DiffReport): string {
  return JSON.stringify(report, null, 2);
}
