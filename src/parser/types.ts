import { xdr } from '@stellar/stellar-sdk';

export interface ContractSpecMap {
  functions: Map<string, xdr.ScSpecFunctionV0>;
  structs: Map<string, xdr.ScSpecUdtStructV0>;
  enums: Map<string, xdr.ScSpecUdtEnumV0>;
  unions: Map<string, xdr.ScSpecUdtUnionV0>;
  errorEnums: Map<string, xdr.ScSpecUdtErrorEnumV0>;
}

/**
 * Indexes an array of raw XDR ScSpecEntry records into a structured ContractSpecMap.
 */
export function normalizeSpecEntries(entries: xdr.ScSpecEntry[]): ContractSpecMap {
  const map: ContractSpecMap = {
    functions: new Map(),
    structs: new Map(),
    enums: new Map(),
    unions: new Map(),
    errorEnums: new Map(),
  };

  for (const entry of entries) {
    switch (entry.switch().name) {
      case 'scSpecEntryFunctionV0': {
        const fn = entry.functionV0();
        map.functions.set(fn.name().toString(), fn);
        break;
      }
      case 'scSpecEntryUdtStructV0': {
        const st = entry.udtStructV0();
        map.structs.set(st.name().toString(), st);
        break;
      }
      case 'scSpecEntryUdtEnumV0': {
        const en = entry.udtEnumV0();
        map.enums.set(en.name().toString(), en);
        break;
      }
      case 'scSpecEntryUdtUnionV0': {
        const un = entry.udtUnionV0();
        map.unions.set(un.name().toString(), un);
        break;
      }
      case 'scSpecEntryUdtErrorEnumV0': {
        const err = entry.udtErrorEnumV0();
        map.errorEnums.set(err.name().toString(), err);
        break;
      }
    }
  }

  return map;
}
