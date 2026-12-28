// The SObject type an Id names, by its key prefix: where several objects share a prefix, or the prefix names another type, the org's answer (cases core/047, describe/249).
import { ApexException, NotImplementedError, idSuffix, type SObjectDescribe, type SourceLoc } from '@napex/apex-model';

const RECORDED: Record<string, string | null> = {
  '000': null,
  '00a': null,
  '00I': 'Partner',
  '01J': 'PicklistMaster',
  '01Q': 'WorkflowRule',
};

export interface KeyPrefixes {
  readonly loc: SourceLoc;
  sobjectByKeyPrefix(prefix: string): SObjectDescribe | undefined;
}

export function typeOfId(schema: KeyPrefixes, id: string): string {
  const prefix = id.slice(0, 3);
  const named = Object.hasOwn(RECORDED, prefix) ? RECORDED[prefix] : schema.sobjectByKeyPrefix(prefix)?.name;
  if (named === null) throw new ApexException('System.SObjectException', `Cannot locate Apex Type for ID: ${id.length === 15 ? id + idSuffix(id) : id}`);
  if (named === undefined) throw new NotImplementedError(`getSObjectType() of the Id ${id}, whose key prefix the schema does not list`, schema.loc, /^\d/.test(prefix) ? 'platform' : 'project-data');
  return named;
}
