// Schema types for field-type-aware formula validation, compatible with the fields of describeSObject().

export type SalesforceFieldType =
  | 'string'
  | 'boolean'
  | 'int'
  | 'double'
  | 'date'
  | 'datetime'
  | 'base64'
  | 'id'
  | 'reference'
  | 'currency'
  | 'textarea'
  | 'percent'
  | 'phone'
  | 'url'
  | 'email'
  | 'combobox'
  | 'picklist'
  | 'multipicklist'
  | 'anyType'
  | 'location'
  | 'time'
  | 'encryptedstring'
  | 'address'
  | 'complexvalue';

export type FormulaType =
  | 'number'
  | 'string'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'time'
  | 'geolocation'
  | 'picklist'
  | 'multipicklist'
  | 'any';

export interface FieldSchema {
  name: string;
  type: SalesforceFieldType;
}

export function toFormulaType(fieldType: SalesforceFieldType): FormulaType {
  switch (fieldType) {
    case 'string':
    case 'textarea':
    case 'id':
    case 'reference':
    case 'phone':
    case 'url':
    case 'email':
    case 'encryptedstring':
    case 'combobox':
    case 'base64':
      return 'string';
    case 'picklist':
      return 'picklist';
    case 'multipicklist':
      return 'multipicklist';
    case 'int':
    case 'double':
    case 'currency':
    case 'percent':
      return 'number';
    case 'boolean':
      return 'boolean';
    case 'date':
      return 'date';
    case 'datetime':
      return 'datetime';
    case 'time':
      return 'time';
    case 'location':
    case 'address':
      return 'geolocation';
    case 'anyType':
    case 'complexvalue':
    default:
      return 'any';
  }
}

const PICKLIST_MARKER = Symbol('isPicklist');
const MULTIPICKLIST_MARKER = Symbol('isMultipicklist');
const FIELD_NAME_MARKER = Symbol('fieldName');

export function markPicklist(value: string, fieldName: string): string {
  const s = new String(value) as unknown as Record<symbol, unknown>;
  s[PICKLIST_MARKER] = true;
  s[FIELD_NAME_MARKER] = fieldName;
  return s as unknown as string;
}

export function markMultipicklist(value: string, fieldName: string): string {
  const s = new String(value) as unknown as Record<symbol, unknown>;
  s[MULTIPICKLIST_MARKER] = true;
  s[FIELD_NAME_MARKER] = fieldName;
  return s as unknown as string;
}

export function isPicklistValue(value: unknown): boolean {
  return value instanceof String && (value as unknown as Record<symbol, boolean>)[PICKLIST_MARKER] === true;
}

export function isMultipicklistValue(value: unknown): boolean {
  return value instanceof String && (value as unknown as Record<symbol, boolean>)[MULTIPICKLIST_MARKER] === true;
}

export function isAnyPicklistValue(value: unknown): boolean {
  return isPicklistValue(value) || isMultipicklistValue(value);
}

export function getPicklistFieldName(value: unknown): string | null {
  if (value instanceof String) {
    const name = (value as unknown as Record<symbol, string>)[FIELD_NAME_MARKER];
    return name ?? null;
  }
  return null;
}

export const SCHEMA_SELF_KEY = '$record';

export type SchemaInput = FieldSchema[] | Record<string, FieldSchema[]>;

export interface FieldTypeInfo {
  formulaType: FormulaType;
  salesforceType: SalesforceFieldType;
}

function buildSingleFieldTypeMap(fields: FieldSchema[]): Map<string, FieldTypeInfo> {
  const map = new Map<string, FieldTypeInfo>();
  for (const field of fields) {
    map.set(field.name.toLowerCase(), {
      formulaType: toFormulaType(field.type),
      salesforceType: field.type,
    });
  }
  return map;
}

export class SchemaMap {
  private maps: Map<string, Map<string, FieldTypeInfo>>;

  constructor(input: SchemaInput) {
    this.maps = new Map();
    if (Array.isArray(input)) {
      this.maps.set(SCHEMA_SELF_KEY, buildSingleFieldTypeMap(input));
    } else {
      for (const [key, fields] of Object.entries(input)) {
        this.maps.set(key.toLowerCase(), buildSingleFieldTypeMap(fields));
      }
    }
  }

  getField(fieldName: string): FieldTypeInfo | undefined {
    return this.maps.get(SCHEMA_SELF_KEY)?.get(fieldName.toLowerCase());
  }

  getRelatedField(relationshipPath: string, fieldName: string): FieldTypeInfo | undefined {
    return this.maps.get(relationshipPath.toLowerCase())?.get(fieldName.toLowerCase());
  }

  hasRootSchema(): boolean {
    return this.maps.has(SCHEMA_SELF_KEY);
  }

  hasSchemaFor(relationshipPath: string): boolean {
    return this.maps.has(relationshipPath.toLowerCase());
  }
}
