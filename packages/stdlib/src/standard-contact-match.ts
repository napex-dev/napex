// The standard Contact matching rule of a new org, as far as its publication and case soql/318 settle it: a certain match, a certain non-match, or a Gap.
//
// Published ("Standard Contact Matching Rule", Salesforce Help): two records are compared only when they share a match key, which is the email, or the first
// initial and last name with the email, the company or the phone; the equation asks First Name AND Last Name AND one of Email, Phone, Title with the account,
// or Mailing Street with more. Its fuzzy methods (nicknames, sounds, edit distance) are not built: a pair they would have to decide raises.

import { NotImplementedError, type NativeContext } from '@napex/plugin-api';
import { orgStore } from './org-store.ts';
import type { StoredFields } from './order-of-execution/stored-row.ts';

const text = (fields: StoredFields, name: string): string | null => {
  const v = fields.get(name)?.value;
  return v?.t === 'String' && v.v.trim() !== '' ? v.v.trim().toLowerCase() : null;
};

const alike = (a: string | null, b: string | null) => a !== null && a === b;

/** An email as its match key may hold it: the publication's examples drop punctuation and a subdomain. */
const emailKey = (email: string): string => {
  const at = email.lastIndexOf('@');
  return `${email.slice(0, at).replace(/[^\p{L}\p{N}]/gu, '')}@${email.slice(at + 1).split('.').slice(-2).join('.')}`;
};

/** A phone as its match key holds it: without a leading 1 and the last four digits. */
const phoneKeys = (fields: StoredFields): string[] =>
  ['phone', 'mobilephone', 'homephone', 'otherphone'].flatMap((name) => {
    const digits = (text(fields, name) ?? '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    return digits.length > 4 ? [digits.slice(0, -4)] : [];
  });

/** The first five letters of the record's account name, as a company key holds them. */
function companyKey(ctx: NativeContext, fields: StoredFields): string | null {
  const id = fields.get('accountid')?.value;
  if (id?.t !== 'String') return null;
  const account = orgStore(ctx).records.get(id.v);
  return account ? (text(account.fields, 'name')?.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 5) ?? null) : null;
}

/** Whether no clause of the equation can hold for the record: each needs one of these, and a blank matches nothing. */
const comparesNothing = (fields: StoredFields) => ['email', 'phone', 'mobilephone', 'homephone', 'otherphone', 'title', 'mailingstreet'].every((f) => text(fields, f) === null);

function verdict(ctx: NativeContext, a: StoredFields, b: StoredFields): 'match' | 'none' | 'unsettled' {
  const [emailA, emailB] = [text(a, 'email'), text(b, 'email')];
  const names = alike(text(a, 'firstname'), text(b, 'firstname')) && alike(text(a, 'lastname'), text(b, 'lastname'));
  if (names && (alike(emailA, emailB) || alike(text(a, 'phone'), text(b, 'phone')))) return 'match';
  if (comparesNothing(a) || comparesNothing(b)) return 'none';
  const phones = phoneKeys(b);
  const shares =
    (emailA !== null && emailB !== null && emailKey(emailA) === emailKey(emailB)) ||
    phoneKeys(a).some((p) => phones.includes(p)) ||
    alike(companyKey(ctx, a), companyKey(ctx, b));
  return shares ? 'unsettled' : 'none';
}

/** The stored Contacts the rule finds for the record, in the order they were stored; the record itself is not one. */
export function standardContactMatches(ctx: NativeContext, fields: StoredFields, id: string | null): string[] {
  const describe = ctx.sobject('Contact')!;
  const ids: string[] = [];
  for (const other of orgStore(ctx).records.rowsOf(describe)) {
    if (other.id === id) continue;
    const found = verdict(ctx, fields, other.fields);
    if (found === 'unsettled') throw new NotImplementedError('the fuzzy matching of the standard Contact matching rule', ctx.loc);
    if (found === 'match') ids.push(other.id);
  }
  return ids;
}
