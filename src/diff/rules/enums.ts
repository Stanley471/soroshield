import { xdr } from '@stellar/stellar-sdk';
import { DiffFinding } from '../types.js';
import { formatSpecType } from '../type-formatter.js';

/**
 * Diffs Soroban UDT enums (`ScSpecUdtEnumV0`) between old and new specs.
 */
export function diffEnums(
  oldEnums: Map<string, xdr.ScSpecUdtEnumV0>,
  newEnums: Map<string, xdr.ScSpecUdtEnumV0>
): DiffFinding[] {
  const findings: DiffFinding[] = [];

  for (const [name, oldEnum] of oldEnums) {
    const newEnum = newEnums.get(name);
    if (!newEnum) {
      findings.push({
        id: 'ENUM_REMOVED',
        severity: 'BREAKING',
        category: 'ENUM',
        target: name,
        message: `Enum '${name}' was removed.`,
      });
      continue;
    }

    const oldCases = new Map(oldEnum.cases().map((c) => [c.name().toString(), c.value()]));
    const newCases = new Map(newEnum.cases().map((c) => [c.name().toString(), c.value()]));

    for (const [caseName, oldVal] of oldCases) {
      const newVal = newCases.get(caseName);
      if (newVal === undefined) {
        findings.push({
          id: 'ENUM_VARIANT_REMOVED',
          severity: 'BREAKING',
          category: 'ENUM',
          target: `${name}::${caseName}`,
          message: `Enum variant '${name}::${caseName}' (value ${oldVal}) was removed.`,
        });
      } else if (newVal !== oldVal) {
        findings.push({
          id: 'ENUM_VARIANT_VALUE_CHANGED',
          severity: 'BREAKING',
          category: 'ENUM',
          target: `${name}::${caseName}`,
          message: `Enum variant '${name}::${caseName}' changed value from ${oldVal} to ${newVal}.`,
          oldValue: String(oldVal),
          newValue: String(newVal),
        });
      }
    }

    for (const [caseName, newVal] of newCases) {
      if (!oldCases.has(caseName)) {
        findings.push({
          id: 'ENUM_VARIANT_ADDED',
          severity: 'WARNING',
          category: 'ENUM',
          target: `${name}::${caseName}`,
          message: `Enum variant '${name}::${caseName}' (value ${newVal}) was added.`,
          newValue: String(newVal),
        });
      }
    }
  }

  for (const [name] of newEnums) {
    if (!oldEnums.has(name)) {
      findings.push({
        id: 'ENUM_ADDED',
        severity: 'NON_BREAKING',
        category: 'ENUM',
        target: name,
        message: `New enum '${name}' was added.`,
      });
    }
  }

  return findings;
}

function formatUnionCase(c: xdr.ScSpecUdtUnionCaseV0): string {
  if (c.switch().name === 'scSpecUdtUnionCaseVoidV0') {
    return 'void';
  }
  const types = c.tupleCase().type().map(formatSpecType);
  return `(${types.join(', ')})`;
}

/**
 * Diffs Soroban UDT unions (`ScSpecUdtUnionV0`) between old and new specs.
 */
export function diffUnions(
  oldUnions: Map<string, xdr.ScSpecUdtUnionV0>,
  newUnions: Map<string, xdr.ScSpecUdtUnionV0>
): DiffFinding[] {
  const findings: DiffFinding[] = [];

  for (const [name, oldUnion] of oldUnions) {
    const newUnion = newUnions.get(name);
    if (!newUnion) {
      findings.push({
        id: 'UNION_REMOVED',
        severity: 'BREAKING',
        category: 'UNION',
        target: name,
        message: `Union '${name}' was removed.`,
      });
      continue;
    }

    const getCaseName = (c: xdr.ScSpecUdtUnionCaseV0) =>
      c.switch().name === 'scSpecUdtUnionCaseVoidV0'
        ? c.voidCase().name().toString()
        : c.tupleCase().name().toString();

    const oldCases = new Map(oldUnion.cases().map((c) => [getCaseName(c), formatUnionCase(c)]));
    const newCases = new Map(newUnion.cases().map((c) => [getCaseName(c), formatUnionCase(c)]));

    for (const [caseName, oldPayload] of oldCases) {
      const newPayload = newCases.get(caseName);
      if (newPayload === undefined) {
        findings.push({
          id: 'UNION_VARIANT_REMOVED',
          severity: 'BREAKING',
          category: 'UNION',
          target: `${name}::${caseName}`,
          message: `Union variant '${name}::${caseName}' was removed.`,
        });
      } else if (newPayload !== oldPayload) {
        findings.push({
          id: 'UNION_VARIANT_PAYLOAD_CHANGED',
          severity: 'BREAKING',
          category: 'UNION',
          target: `${name}::${caseName}`,
          message: `Union variant '${name}::${caseName}' payload changed from '${oldPayload}' to '${newPayload}'.`,
          oldValue: oldPayload,
          newValue: newPayload,
        });
      }
    }

    for (const [caseName, newPayload] of newCases) {
      if (!oldCases.has(caseName)) {
        findings.push({
          id: 'UNION_VARIANT_ADDED',
          severity: 'WARNING',
          category: 'UNION',
          target: `${name}::${caseName}`,
          message: `Union variant '${name}::${caseName}' (${newPayload}) was added.`,
          newValue: newPayload,
        });
      }
    }
  }

  for (const [name] of newUnions) {
    if (!oldUnions.has(name)) {
      findings.push({
        id: 'UNION_ADDED',
        severity: 'NON_BREAKING',
        category: 'UNION',
        target: name,
        message: `New union '${name}' was added.`,
      });
    }
  }

  return findings;
}
