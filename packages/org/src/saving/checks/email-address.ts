// What the org takes for an address in an Email field, and how it refuses one (cases dml/914, 915).

import { domainToASCII } from 'node:url';
import { NotImplementedError, findField, type SObjectDescribe, type SObjectState, type SourceLoc, type Value } from '@napex/apex-model';
import type { RowError } from '../order-of-execution/types.ts';

const LOCAL = /^[A-Za-z0-9!#$%&'*+\-/=?^_`{|}~][A-Za-z0-9!#$%&'*+\-/=?^_`{|}~.]*$/;
const LABEL = /^[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?$/u;
const ESCAPED: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function isLocalPart(local: string, loc: SourceLoc): boolean {
  if (local.length < 2 || !local.startsWith('"') || !local.endsWith('"')) return LOCAL.test(local);
  const quoted = local.slice(1, -1);
  if (/\s/.test(quoted)) return false;
  if (!/^[A-Za-z0-9]+$/.test(quoted)) throw new NotImplementedError(`the email address ${local}, quoted`, loc);
  return true;
}

const withoutComment = (address: string): string => address.replace(/^([^()@]+)\([^()@]*\)@/, '$1@');

export const storedAddress = (address: string): string => withoutComment(address).replace(/@([^@]*[^\x00-\x7f][^@]*)$/, (_, domain: string) => `@${domainToASCII(domain)}`);

export function holdsAddress(stored: Value | undefined, address: string): boolean {
  const saved = (text: string) => storedAddress(text.trim().toLowerCase());
  return stored?.t === 'String' && saved(stored.v) === saved(address);
}

function isAddress(given: string, loc: SourceLoc): boolean {
  const address = withoutComment(given);
  if (/[()]/.test(address)) throw new NotImplementedError('an email address with parentheses', loc);
  const at = address.lastIndexOf('@');
  if (at < 0) return false;
  const labels = address.slice(at + 1).split('.');
  return isLocalPart(address.slice(0, at), loc) && labels.length > 1 && labels.every((label) => LABEL.test(label));
}

export interface BadAddress {
  field: string;
  value: string;
  error: RowError;
}

export function badAddress(d: SObjectDescribe, fields: SObjectState['fields'], loc: SourceLoc): BadAddress | null {
  for (const [key, slot] of fields) {
    const v = slot.value;
    const f = v?.t === 'String' ? findField(d, key) : undefined;
    if (f?.type !== 'email' || v?.t !== 'String') continue;
    const value = v.v.trim();
    if (!value || isAddress(value, loc)) continue;
    const message = `${f.label ?? f.name}: invalid email address: ${value.replace(/[&<>"']/g, (c) => ESCAPED[c]!)}`;
    return { field: key, value, error: { code: 'INVALID_EMAIL_ADDRESS', message, fields: [f.name] } };
  }
  return null;
}
