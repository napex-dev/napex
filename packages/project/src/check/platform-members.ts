// The general form of a missing member: its name where Salesforce's own lists of Apex types and methods hold it, and only what they do hold where they do not.

import { platformApexTypes } from '@napex/schema';
import type { NativeUse } from '@napex/apex-type-checker';
import type { OpenedProject } from '../open/index.ts';

type Member = Pick<NativeUse['missing'][number], 'member' | 'owner' | 'name'>;

const UNLISTED = 'a member of a class that is not in the list of Salesforce classes';

export function platformMembers({ apiVersion, schema }: OpenedProject): (use: Member) => string {
  const spellings = new Map<string, string[]>();
  for (const [namespace, types] of Object.entries(platformApexTypes(apiVersion) ?? {})) {
    for (const type of types) {
      const full = `${namespace}.${type}`.toLowerCase();
      spellings.set(full, [full]);
      spellings.set(type.toLowerCase(), [...(spellings.get(type.toLowerCase()) ?? []), full]);
    }
  }
  return ({ member, owner, name }) => {
    const types = spellings.get(owner.toLowerCase());
    if (!types) return UNLISTED;
    return name === 'new' || types.some((type) => schema.platformMethod?.(type, name)) ? member : `${owner}.…`;
  };
}
