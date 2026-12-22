import chalk from 'chalk';
import { DiffReport, Severity } from '../diff/types.js';

function formatBadge(severity: Severity): string {
  switch (severity) {
    case 'BREAKING':
      return chalk.bgRed.white.bold(' BREAKING ');
    case 'WARNING':
      return chalk.bgYellow.black.bold(' WARNING  ');
    case 'NON_BREAKING':
      return chalk.bgGreen.black.bold('   SAFE   ');
  }
}

/**
 * Formats a `DiffReport` for human-readable terminal output.
 */
export function formatTerminalReport(report: DiffReport): string {
  const lines: string[] = [];

  lines.push('');
  lines.push(chalk.bold.cyan('SoroShield — Soroban Upgrade Compatibility Report'));
  lines.push(chalk.gray(`Old: ${report.oldSource}`));
  lines.push(chalk.gray(`New: ${report.newSource}`));
  lines.push('');

  if (report.findings.length === 0) {
    lines.push(chalk.green('✔ No interface changes detected.'));
  } else {
    for (const finding of report.findings) {
      lines.push(`${formatBadge(finding.severity)} ${chalk.bold(finding.target)} — ${finding.message}`);
    }
  }

  lines.push('');
  lines.push(
    `Summary: ${chalk.red(`${report.summary.breaking} breaking`)}, ` +
      `${chalk.yellow(`${report.summary.warnings} warnings`)}, ` +
      `${chalk.green(`${report.summary.nonBreaking} non-breaking`)}`
  );
  lines.push(
    report.summary.compatible
      ? chalk.green.bold('Status: COMPATIBLE')
      : chalk.red.bold('Status: INCOMPATIBLE')
  );
  lines.push('');

  return lines.join('\n');
}
