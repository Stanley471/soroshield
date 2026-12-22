import { xdr } from '@stellar/stellar-sdk';
import { DiffFinding } from '../types.js';

/**
 * Diffs Soroban UDT error enums (`ScSpecUdtErrorEnumV0`) between old and new specs.
 */
export function diffErrorEnums(
  oldErrors: Map<string, xdr.ScSpecUdtErrorEnumV0>,
  newErrors: Map<string, xdr.ScSpecUdtErrorEnumV0>
): DiffFinding[] {
  const findings: DiffFinding[] = [];

  for (const [name, oldErr] of oldErrors) {
    const newErr = newErrors.get(name);
    if (!newErr) {
      findings.push({
        id: 'ERROR_ENUM_REMOVED',
        severity: 'BREAKING',
        category: 'ERROR_ENUM',
        target: name,
        message: `Error enum '${name}' was removed.`,
      });
      continue;
    }

    const oldByCode = new Map(oldErr.cases().map((c) => [c.value(), c.name().toString()]));
    const newByCode = new Map(newErr.cases().map((c) => [c.value(), c.name().toString()]));

    for (const [code, oldCaseName] of oldByCode) {
      const newCaseName = newByCode.get(code);
      if (newCaseName === undefined) {
        findings.push({
          id: 'ERROR_CODE_REMOVED',
          severity: 'BREAKING',
          category: 'ERROR_ENUM',
          target: `${name}::${oldCaseName}`,
          message: `Error code ${code} ('${oldCaseName}') in '${name}' was removed or renumbered.`,
          oldValue: String(code),
        });
      } else if (newCaseName !== oldCaseName) {
        findings.push({
          id: 'ERROR_CODE_RENAMED',
          severity: 'WARNING',
          category: 'ERROR_ENUM',
          target: `${name}::${oldCaseName}`,
          message: `Error code ${code} in '${name}' was renamed from '${oldCaseName}' to '${newCaseName}'.`,
          oldValue: oldCaseName,
          newValue: newCaseName,
        });
      }
    }

    for (const [code, newCaseName] of newByCode) {
      if (!oldByCode.has(code)) {
        findings.push({
          id: 'ERROR_CODE_ADDED',
          severity: 'NON_BREAKING',
          category: 'ERROR_ENUM',
          target: `${name}::${newCaseName}`,
          message: `New error code ${code} ('${newCaseName}') was added to '${name}'.`,
          newValue: String(code),
        });
      }
    }
  }

  for (const [name] of newErrors) {
    if (!oldErrors.has(name)) {
      findings.push({
        id: 'ERROR_ENUM_ADDED',
        severity: 'NON_BREAKING',
        category: 'ERROR_ENUM',
        target: name,
        message: `New error enum '${name}' was added.`,
      });
    }
  }

  return findings;
}
