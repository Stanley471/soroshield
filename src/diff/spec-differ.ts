import { xdr } from '@stellar/stellar-sdk';
import { normalizeSpecEntries } from '../parser/types.js';
import { SoroShieldConfig } from '../config/loader.js';
import { DiffFinding, DiffReport } from './types.js';
import { diffFunctions } from './rules/functions.js';
import { diffStructs } from './rules/structs.js';
import { diffEnums, diffUnions } from './rules/enums.js';
import { diffErrorEnums } from './rules/errors.js';

export interface DiffOptions {
  oldSource: string;
  newSource: string;
  strict?: boolean;
  config?: SoroShieldConfig;
}

/**
 * Compares two Soroban contract specifications (`oldEntries` vs `newEntries`)
 * and returns a structured `DiffReport`.
 */
export function diffSpecs(
  oldEntries: xdr.ScSpecEntry[],
  newEntries: xdr.ScSpecEntry[],
  options: DiffOptions
): DiffReport {
  const oldMap = normalizeSpecEntries(oldEntries);
  const newMap = normalizeSpecEntries(newEntries);
  const cfg = options.config ?? {};
  const ignoredFns = new Set(cfg.ignoreFunctions ?? []);
  const ignoredTypes = new Set(cfg.ignoreTypes ?? []);
  const overrides = cfg.ruleOverrides ?? {};

  const rawFindings: DiffFinding[] = [
    ...diffFunctions(oldMap.functions, newMap.functions),
    ...diffStructs(oldMap.structs, newMap.structs),
    ...diffEnums(oldMap.enums, newMap.enums),
    ...diffUnions(oldMap.unions, newMap.unions),
    ...diffErrorEnums(oldMap.errorEnums, newMap.errorEnums),
  ];

  const findings = rawFindings
    .filter((f) => {
      const baseTarget = f.target.split(/[.(::]/)[0];
      if (f.category === 'FUNCTION' && ignoredFns.has(baseTarget)) return false;
      if (f.category !== 'FUNCTION' && ignoredTypes.has(baseTarget)) return false;
      return true;
    })
    .map((f) => (overrides[f.id] ? { ...f, severity: overrides[f.id] } : f));

  const breaking = findings.filter((f) => f.severity === 'BREAKING').length;
  const warnings = findings.filter((f) => f.severity === 'WARNING').length;
  const nonBreaking = findings.filter((f) => f.severity === 'NON_BREAKING').length;

  const compatible = breaking === 0 && (!options.strict || warnings === 0);

  return {
    oldSource: options.oldSource,
    newSource: options.newSource,
    findings,
    summary: {
      breaking,
      warnings,
      nonBreaking,
      compatible,
    },
    timestamp: new Date().toISOString(),
  };
}
