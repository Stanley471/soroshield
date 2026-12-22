import { xdr } from '@stellar/stellar-sdk';

const PRIMITIVE_TYPE_NAMES: Record<string, string> = {
  scSpecTypeVal: 'Val',
  scSpecTypeBool: 'bool',
  scSpecTypeVoid: 'void',
  scSpecTypeError: 'Error',
  scSpecTypeU32: 'u32',
  scSpecTypeI32: 'i32',
  scSpecTypeU64: 'u64',
  scSpecTypeI64: 'i64',
  scSpecTypeTimepoint: 'Timepoint',
  scSpecTypeDuration: 'Duration',
  scSpecTypeU128: 'u128',
  scSpecTypeI128: 'i128',
  scSpecTypeU256: 'u256',
  scSpecTypeI256: 'i256',
  scSpecTypeBytes: 'Bytes',
  scSpecTypeString: 'String',
  scSpecTypeSymbol: 'Symbol',
  scSpecTypeAddress: 'Address',
  scSpecTypeMuxedAddress: 'MuxedAddress',
};

/**
 * Formats an `xdr.ScSpecTypeDef` into a human-readable Soroban type string.
 */
export function formatSpecType(typeDef: xdr.ScSpecTypeDef): string {
  const kind = typeDef.switch().name;
  if (kind in PRIMITIVE_TYPE_NAMES) {
    return PRIMITIVE_TYPE_NAMES[kind];
  }

  switch (kind) {
    case 'scSpecTypeOption':
      return `Option<${formatSpecType(typeDef.option().valueType())}>`;
    case 'scSpecTypeResult': {
      const res = typeDef.result();
      return `Result<${formatSpecType(res.okType())}, ${formatSpecType(res.errorType())}>`;
    }
    case 'scSpecTypeVec':
      return `Vec<${formatSpecType(typeDef.vec().elementType())}>`;
    case 'scSpecTypeMap': {
      const map = typeDef.map();
      return `Map<${formatSpecType(map.keyType())}, ${formatSpecType(map.valueType())}>`;
    }
    case 'scSpecTypeTuple': {
      const types = typeDef.tuple().valueTypes().map(formatSpecType);
      return `(${types.join(', ')})`;
    }
    case 'scSpecTypeBytesN':
      return `BytesN<${typeDef.bytesN().n()}>`;
    case 'scSpecTypeUdt':
      return typeDef.udt().name().toString();
    default:
      return kind;
  }
}

/**
 * Returns true if two `xdr.ScSpecTypeDef` values represent the exact same type.
 */
export function areSpecTypesEqual(a: xdr.ScSpecTypeDef, b: xdr.ScSpecTypeDef): boolean {
  return formatSpecType(a) === formatSpecType(b);
}
