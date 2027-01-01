// The general form of a missing member: its name where Salesforce's own lists of Apex types and methods hold it, and only what they do hold where they do not.

import { platformApexTypes } from '@napex/schema';
import type { NativeUse } from '@napex/apex-type-checker';
import type { OpenedProject } from '../open/index.ts';

type Member = Pick<NativeUse['missing'][number], 'member' | 'owner' | 'name'>;

const UNLISTED = 'a member of a class that is not in the list of Salesforce classes';

export function platformMembers({ apiVersion, schema }: OpenedProject): (use: Member) => string {
  const listed = new Set(Object.entries(platformApexTypes(apiVersion) ?? {}).flatMap(([namespace, types]) => types.map((type) => `${namespace}.${type}`.toLowerCase())));
  return ({ member, owner, name }) => {
    const type = (owner.includes('.') ? owner : `System.${owner}`).toLowerCase();
    if (!listed.has(type)) return UNLISTED;
    return name === 'new' || schema.platformMethod?.(type, name) ? member : `${owner}.…`;
  };
}
