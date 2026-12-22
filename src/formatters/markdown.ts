import { DiffReport } from '../diff/types.js';

/**
 * Formats a `DiffReport` as a GitHub-flavored Markdown summary table for PR comments.
 */
export function formatMarkdownReport(report: DiffReport): string {
  const statusIcon = report.summary.compatible ? '✅ Compatible' : '❌ Incompatible';
  const lines: string[] = [
    `## 🛡️ SoroShield Compatibility Report: ${statusIcon}`,
    '',
    `- **Old:** \`${report.oldSource}\``,
    `- **New:** \`${report.newSource}\``,
    `- **Summary:** ${report.summary.breaking} breaking, ${report.summary.warnings} warnings, ${report.summary.nonBreaking} non-breaking`,
    '',
  ];

  if (report.findings.length === 0) {
    lines.push('_No interface changes detected._');
  } else {
    lines.push('| Severity | Category | Target | Details |');
    lines.push('| --- | --- | --- | --- |');
    for (const f of report.findings) {
      const sev =
        f.severity === 'BREAKING'
          ? '🔴 BREAKING'
          : f.severity === 'WARNING'
            ? '🟡 WARNING'
            : '🟢 SAFE';
      lines.push(`| ${sev} | ${f.category} | \`${f.target}\` | ${f.message} |`);
    }
  }

  return lines.join('\n');
}
