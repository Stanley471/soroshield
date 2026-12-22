import { xdr } from '@stellar/stellar-sdk';
import { DiffFinding } from '../types.js';
import { areSpecTypesEqual, formatSpecType } from '../type-formatter.js';

/**
 * Diffs Soroban UDT structs (`ScSpecUdtStructV0`) between old and new specs.
 */
export function diffStructs(
  oldStructs: Map<string, xdr.ScSpecUdtStructV0>,
  newStructs: Map<string, xdr.ScSpecUdtStructV0>
): DiffFinding[] {
  const findings: DiffFinding[] = [];

  for (const [name, oldStruct] of oldStructs) {
    const newStruct = newStructs.get(name);
    if (!newStruct) {
      findings.push({
        id: 'STRUCT_REMOVED',
        severity: 'BREAKING',
        category: 'STRUCT',
        target: name,
        message: `Struct '${name}' was removed.`,
      });
      continue;
    }

    const oldFields = oldStruct.fields();
    const newFields = newStruct.fields();
    const newFieldMap = new Map<string, { index: number; field: xdr.ScSpecUdtStructFieldV0 }>();
    newFields.forEach((f, idx) => newFieldMap.set(f.name().toString(), { index: idx, field: f }));

    for (let i = 0; i < oldFields.length; i++) {
      const oldField = oldFields[i];
      const fieldName = oldField.name().toString();
      const match = newFieldMap.get(fieldName);

      if (!match) {
        findings.push({
          id: 'STRUCT_FIELD_REMOVED',
          severity: 'BREAKING',
          category: 'STRUCT',
          target: `${name}.${fieldName}`,
          message: `Field '${fieldName}' was removed from struct '${name}'.`,
        });
        continue;
      }

      if (match.index !== i) {
        findings.push({
          id: 'STRUCT_FIELD_REORDERED',
          severity: 'BREAKING',
          category: 'STRUCT',
          target: `${name}.${fieldName}`,
          message: `Field '${fieldName}' in struct '${name}' moved from index ${i} to ${match.index}.`,
          oldValue: String(i),
          newValue: String(match.index),
        });
      }

      if (!areSpecTypesEqual(oldField.type(), match.field.type())) {
        findings.push({
          id: 'STRUCT_FIELD_TYPE_CHANGED',
          severity: 'BREAKING',
          category: 'STRUCT',
          target: `${name}.${fieldName}`,
          message: `Field '${fieldName}' in struct '${name}' changed type from '${formatSpecType(oldField.type())}' to '${formatSpecType(match.field.type())}'.`,
          oldValue: formatSpecType(oldField.type()),
          newValue: formatSpecType(match.field.type()),
        });
      }
    }

    const oldFieldNames = new Set(oldFields.map((f) => f.name().toString()));
    for (const newField of newFields) {
      const fieldName = newField.name().toString();
      if (!oldFieldNames.has(fieldName)) {
        findings.push({
          id: 'STRUCT_FIELD_ADDED',
          severity: 'WARNING',
          category: 'STRUCT',
          target: `${name}.${fieldName}`,
          message: `Field '${fieldName}' (${formatSpecType(newField.type())}) was added to struct '${name}'.`,
          newValue: formatSpecType(newField.type()),
        });
      }
    }
  }

  for (const [name] of newStructs) {
    if (!oldStructs.has(name)) {
      findings.push({
        id: 'STRUCT_ADDED',
        severity: 'NON_BREAKING',
        category: 'STRUCT',
        target: name,
        message: `New struct '${name}' was added.`,
      });
    }
  }

  return findings;
}
