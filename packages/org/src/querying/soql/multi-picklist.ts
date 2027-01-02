// INCLUDES and EXCLUDES: which fields they filter, what the written values ask for, and whether a multi-select picklist meets them (cases soql/523-530, workflow/020).

import { ApexException, NotImplementedError, type FieldDescribe, type QueryCondition, type SObjectDescribe, type SourceLoc, type Value } from '@napex/apex-model';
import { entriesOf, entryKnowledge } from '../../records/index.ts';
import type { Asking } from '../querier.ts';

type Comparison = Extract<QueryCondition, { kind: 'compare' }>;
export type PicklistFilter = Comparison & { op: 'includes' | 'excludes' };

export const isPicklistFilter = (c: QueryCondition): c is PicklistFilter => c.kind === 'compare' && (c.op === 'includes' || c.op === 'excludes');

function operatorRefusal({ type }: FieldDescribe): string | undefined {
  if (type === 'multipicklist') return undefined;
  if (type === 'id' || type === 'reference') return 'invalid operator on id field';
  return type === 'boolean' ? 'boolean fields can only use the = or != operator' : 'includes or excludes operator only valid on multipicklist field';
}

export function checkPicklistFilters(c: QueryCondition, fieldAt: (path: readonly string[]) => FieldDescribe | undefined, loc: SourceLoc): void {
  if (c.kind === 'not') return checkPicklistFilters(c.item, fieldAt, loc);
  if (c.kind !== 'compare') return c.items.forEach((item) => checkPicklistFilters(item, fieldAt, loc));
  if (!isPicklistFilter(c)) return;
  const field = fieldAt(c.path);
  if (!field || field.type === 'encryptedstring') throw new NotImplementedError(`${c.op.toUpperCase()} on ${field ? 'an encrypted field' : c.path.join('.')}`, loc);
  const refused = operatorRefusal(field);
  if (refused) throw new ApexException('System.QueryException', refused);
  if ((c.value as Value[]).some((v) => v !== null && v.t !== 'String')) throw new ApexException('System.QueryException', `value of filter criterion for field '${field.name}' must be of type string and should be enclosed in quotes`);
}

export interface AskedEntries {
  blanks: number;
  groups: readonly (readonly string[])[];
}

export function askedEntries(at: Asking, d: SObjectDescribe, field: FieldDescribe, values: readonly Value[]): AskedEntries {
  const knowledge = entryKnowledge(at.run, d, field);
  const written = values.map(entriesOf);
  const isKnown = (entry: string): boolean => {
    const found = knowledge(entry);
    if (found === 'unrecorded') throw new NotImplementedError('INCLUDES or EXCLUDES with a value the picklist does not define, which a record held or tried to hold before', at.loc);
    return found === 'known';
  };
  return {
    blanks: written.filter((entries) => !entries.length).length,
    groups: written.map((entries) => entries.filter(isKnown)).filter((entries) => entries.length),
  };
}

export function meets(op: PicklistFilter['op'], negated: boolean, stored: Value, { blanks, groups }: AskedEntries): boolean {
  const held = new Set(entriesOf(stored));
  if (!held.size) {
    if (op === 'includes') return negated ? !blanks && !groups.length : blanks > 0;
    return negated ? blanks > 0 && !groups.length : !blanks;
  }
  const holdsGroup = groups.some((entries) => entries.every((entry) => held.has(entry)));
  if (op === 'includes') return holdsGroup !== negated;
  return negated ? !blanks && holdsGroup : blanks > 0 || !holdsGroup;
}
