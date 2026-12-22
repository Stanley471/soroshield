import { xdr } from '@stellar/stellar-sdk';
import { DiffFinding } from '../types.js';
import { areSpecTypesEqual, formatSpecType } from '../type-formatter.js';

/**
 * Diffs public Soroban contract functions (`ScSpecFunctionV0`) between old and new specs.
 */
export function diffFunctions(
  oldFns: Map<string, xdr.ScSpecFunctionV0>,
  newFns: Map<string, xdr.ScSpecFunctionV0>
): DiffFinding[] {
  const findings: DiffFinding[] = [];

  for (const [name, oldFn] of oldFns) {
    const newFn = newFns.get(name);
    if (!newFn) {
      findings.push({
        id: 'FUNC_REMOVED',
        severity: 'BREAKING',
        category: 'FUNCTION',
        target: name,
        message: `Public function '${name}' was removed.`,
      });
      continue;
    }

    const oldInputs = oldFn.inputs();
    const newInputs = newFn.inputs();

    if (oldInputs.length !== newInputs.length) {
      findings.push({
        id: 'FUNC_PARAM_COUNT_CHANGED',
        severity: 'BREAKING',
        category: 'FUNCTION',
        target: name,
        message: `Function '${name}' parameter count changed from ${oldInputs.length} to ${newInputs.length}.`,
        oldValue: `(${oldInputs.map((i) => `${i.name().toString()}: ${formatSpecType(i.type())}`).join(', ')})`,
        newValue: `(${newInputs.map((i) => `${i.name().toString()}: ${formatSpecType(i.type())}`).join(', ')})`,
      });
    } else {
      for (let i = 0; i < oldInputs.length; i++) {
        const oldParam = oldInputs[i];
        const newParam = newInputs[i];
        const oldParamName = oldParam.name().toString();
        const newParamName = newParam.name().toString();

        if (!areSpecTypesEqual(oldParam.type(), newParam.type())) {
          findings.push({
            id: 'FUNC_PARAM_TYPE_CHANGED',
            severity: 'BREAKING',
            category: 'FUNCTION',
            target: `${name}(${oldParamName})`,
            message: `Parameter #${i + 1} ('${oldParamName}') of '${name}' changed type from '${formatSpecType(oldParam.type())}' to '${formatSpecType(newParam.type())}'.`,
            oldValue: formatSpecType(oldParam.type()),
            newValue: formatSpecType(newParam.type()),
          });
        } else if (oldParamName !== newParamName) {
          findings.push({
            id: 'FUNC_PARAM_RENAMED',
            severity: 'WARNING',
            category: 'FUNCTION',
            target: `${name}(${oldParamName} -> ${newParamName})`,
            message: `Parameter #${i + 1} of '${name}' was renamed from '${oldParamName}' to '${newParamName}'.`,
            oldValue: oldParamName,
            newValue: newParamName,
          });
        }
      }
    }

    const oldOutputs = oldFn.outputs().map(formatSpecType);
    const newOutputs = newFn.outputs().map(formatSpecType);
    const oldRet = oldOutputs.length > 0 ? oldOutputs.join(', ') : 'void';
    const newRet = newOutputs.length > 0 ? newOutputs.join(', ') : 'void';

    if (oldRet !== newRet) {
      findings.push({
        id: 'FUNC_RETURN_TYPE_CHANGED',
        severity: 'BREAKING',
        category: 'FUNCTION',
        target: name,
        message: `Return type of '${name}' changed from '${oldRet}' to '${newRet}'.`,
        oldValue: oldRet,
        newValue: newRet,
      });
    }
  }

  for (const [name] of newFns) {
    if (!oldFns.has(name)) {
      findings.push({
        id: 'FUNC_ADDED',
        severity: 'NON_BREAKING',
        category: 'FUNCTION',
        target: name,
        message: `New public function '${name}' was added.`,
      });
    }
  }

  return findings;
}
