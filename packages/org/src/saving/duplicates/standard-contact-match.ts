// The standard Contact matching rule as cases soql/318 and tests/Tst_S88Matching settle it; pairs that need fuzzy matching are a Gap.
import type { CheckedOrg } from '../checks/checked.ts';
import { NotImplementedError } from '@napex/apex-model';
import type { StoredFields } from '../../records/index.ts';

type ContactOrg = Pick<CheckedOrg, 'loc' | 'records' | 'sobject'>;

const text = (fields: StoredFields, name: string): string | null => {
  const v = fields.get(name)?.value;
  return v?.t === 'String' && v.v.trim() !== '' ? v.v.trim().toLowerCase() : null;
};

const alike = (a: string | null, b: string | null) => a !== null && a === b;

const emailKey = (email: string): string => {
  const at = email.lastIndexOf('@');
  return `${email.slice(0, at).replace(/[^\p{L}\p{N}]/gu, '')}@${email.slice(at + 1).split('.').slice(-2).join('.')}`;
};

const phoneKeys = (fields: StoredFields, names = ['phone', 'mobilephone', 'homephone', 'otherphone']): string[] =>
  names.flatMap((name) => {
    const digits = (text(fields, name) ?? '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    return digits.length > 4 ? [digits.slice(0, -4)] : [];
  });

function companyKey(org: ContactOrg, fields: StoredFields): string | null {
  const id = fields.get('accountid')?.value;
  if (id?.t !== 'String') return null;
  const account = org.records.get(id.v);
  return account ? (text(account.fields, 'name')?.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 5) ?? null) : null;
}

const comparesNothing = (fields: StoredFields) => ['email', 'phone', 'mobilephone', 'homephone', 'otherphone', 'title', 'mailingstreet'].every((f) => text(fields, f) === null);

const sharesPhone = (a: StoredFields, b: StoredFields, names?: string[]): boolean => {
  const held = phoneKeys(b);
  return phoneKeys(a, names).some((p) => held.includes(p));
};

const sharesEmailKey = (a: StoredFields, b: StoredFields): boolean => {
  const [x, y] = [text(a, 'email'), text(b, 'email')];
  return x !== null && y !== null && emailKey(x) === emailKey(y);
};

function sameNameUnsettled(org: ContactOrg, a: StoredFields, b: StoredFields): boolean {
  const titled = text(a, 'title') !== null && text(b, 'title') !== null;
  return (
    sharesEmailKey(a, b) ||
    sharesPhone(a, b, ['phone', 'homephone', 'otherphone']) ||
    sharesPhone(b, a, ['phone', 'homephone', 'otherphone']) ||
    (titled && (alike(companyKey(org, a), companyKey(org, b)) || (text(a, 'mailingstreet') !== null && text(b, 'mailingstreet') !== null)))
  );
}

function verdict(org: ContactOrg, a: StoredFields, b: StoredFields): 'match' | 'none' | 'unsettled' {
  const names = alike(text(a, 'firstname'), text(b, 'firstname')) && alike(text(a, 'lastname'), text(b, 'lastname'));
  const titledAtAccount = alike(text(a, 'title'), text(b, 'title')) && alike(text(a, 'accountid'), text(b, 'accountid'));
  if (names && (alike(text(a, 'email'), text(b, 'email')) || alike(text(a, 'phone'), text(b, 'phone')) || titledAtAccount)) return 'match';
  if (comparesNothing(a) || comparesNothing(b)) return 'none';
  if (names) return sameNameUnsettled(org, a, b) ? 'unsettled' : 'none';
  return sharesEmailKey(a, b) || sharesPhone(a, b) || alike(companyKey(org, a), companyKey(org, b)) ? 'unsettled' : 'none';
}

export function standardContactMatches(org: ContactOrg, fields: StoredFields, id: string | null): string[] {
  const describe = org.sobject('Contact')!;
  const ids: string[] = [];
  for (const other of org.records.rowsOf(describe)) {
    if (other.id === id) continue;
    const found = verdict(org, fields, other.fields);
    if (found === 'unsettled') throw new NotImplementedError('the fuzzy matching of the standard Contact matching rule', org.loc);
    if (found === 'match') ids.push(other.id);
  }
  return ids;
}
