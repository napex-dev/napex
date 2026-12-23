// Which org variant's standard schema a run reads: the one a one-way setting flag needs (docs/explanation/design/saves.md, docs/explanation/design/project.md).

import { idSuffix, type RecordType } from '@napex/plugin-api';
import type { OrgSetting } from '@napex/mirror';
import type { ProjectFlags } from './open.ts';

/** The variant that has each one-way setting on. A setting with none (multiCurrency) cannot be turned on. */
const VARIANT_OF: Partial<Record<OrgSetting, string>> = {
  personAccounts: 'person-accounts',
  contactsToMultipleAccounts: 'multi-account-contacts',
};

/** An Id of the right kind for a record type made locally: the key prefix, a counter, the checksum. */
const localId = (n: number) => {
  const id15 = `012000000000${String(n).padStart(3, '0')}`;
  return id15 + idSuffix(id15);
};

/**
 * The record types a variant's org has of itself, which the standard schema (without an org's own record types) lacks: Person Accounts
 * makes Account a Business Account and a Person Account type. Their Ids are local, as the org's differ in every org.
 */
export function variantRecordTypes(variant: string | undefined): Record<string, RecordType[]> {
  if (variant !== 'person-accounts') return {};
  return {
    account: [
      { developerName: 'Business_Account', name: 'Business Account', id: localId(1), active: true, default: true },
      { developerName: 'PersonAccount', name: 'Person Account', id: localId(2), active: true },
    ],
  };
}

/** The variant the flags ask for: the one the settings they turn on need (an internal `variant` may name one too; no command line flag does); a conflict between them is an error. */
export function variantFor(flags: ProjectFlags): string | undefined {
  const needed = Object.entries(flags.settings ?? {}).flatMap(([name, on]) => (on && name in VARIANT_OF ? [{ name, variant: VARIANT_OF[name as OrgSetting]! }] : []));
  if (needed.length > 1) throw new Error(`${needed.map((n) => n.name).join(' and ')} together: no org variant has both`);
  const [one] = needed;
  if (one && flags.variant && flags.variant !== one.variant) throw new Error(`${one.name} needs the ${one.variant} variant, but the variant is ${flags.variant}`);
  return one?.variant ?? flags.variant;
}
