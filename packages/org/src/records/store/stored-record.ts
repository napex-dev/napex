// A record as the store holds it, and the ranges its Id tells apart: what the store's parts share.
import { idSuffix, type SObjectDescribe, type Value } from '@napex/apex-model';

export type StoredFields = Map<string, { name: string; value: Value }>;

export interface StoredRecord {
  readonly id: string;
  describe: SObjectDescribe;
  fields: StoredFields;
  deleted: boolean;
  deletedBy?: string;
  cascadeOf?: string;
  cascaded?: readonly string[];
  unlinked?: readonly { id: string; key: string }[];
  emptied?: true;
}

export const DML_ID_RANGE = '5B0';
export const SEED_ID_RANGE = '5B1';
export const USER_ID_RANGE = '5B2';
export const STANDARD_PRICEBOOK_ID = `01s${USER_ID_RANGE}000000001` + idSuffix(`01s${USER_ID_RANGE}000000001`);

export interface WriteOptions {
  asIs?: boolean;
  now?: Value;
}
