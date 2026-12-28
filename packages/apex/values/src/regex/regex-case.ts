// Case-insensitive matching as the org folds it (cases regex/154-162): ASCII only, or Java's Unicode fold under (?u).
import { type SourceLoc } from '@napex/apex-model';
import { gap } from './regex-syntax.ts';
import type { Translated } from './regex-types.ts';

const RECORDED_FAMILIES = [
  'sS\u017f',
  'kK\u212a',
  'iI\u0131\u0130',
  '\u03c3\u03a3\u03c2',
  '\u00b5\u03bc\u039c',
  '\u01c5\u01c4\u01c6',
  '\u00e5\u00c5\u212b',
  '\u03c9\u03a9\u2126',
  '\u03b8\u0398\u03d1\u03f4',
  '\u03b2\u0392\u03d0',
  '\u03b5\u0395\u03f5',
  '\u03ba\u039a\u03f0',
  '\u03c0\u03a0\u03d6',
  '\u03c1\u03a1\u03f1',
  '\u03c6\u03a6\u03d5',
  '\u03b9\u0399\u0345\u1fbe',
  '\u1e61\u1e60\u1e9b',
  '\u01c8\u01c7\u01c9',
  '\u01cb\u01ca\u01cc',
  '\u01f2\u01f1\u01f3',
  '\u0432\u0412\u1c80',
  '\u0434\u0414\u1c81',
  '\u043e\u041e\u1c82',
  '\u0441\u0421\u1c83',
  '\u0442\u0422\u1c84\u1c85',
  '\u044a\u042a\u1c86',
  '\u0463\u0462\u1c87',
  '\ua64b\ua64a\u1c88',
  '\u1f80\u1f88',
  '\u1f81\u1f89',
  '\u1f82\u1f8a',
  '\u1f83\u1f8b',
  '\u1f84\u1f8c',
  '\u1f85\u1f8d',
  '\u1f86\u1f8e',
  '\u1f87\u1f8f',
  '\u1f90\u1f98',
  '\u1f91\u1f99',
  '\u1f92\u1f9a',
  '\u1f93\u1f9b',
  '\u1f94\u1f9c',
  '\u1f95\u1f9d',
  '\u1f96\u1f9e',
  '\u1f97\u1f9f',
  '\u1fa0\u1fa8',
  '\u1fa1\u1fa9',
  '\u1fa2\u1faa',
  '\u1fa3\u1fab',
  '\u1fa4\u1fac',
  '\u1fa5\u1fad',
  '\u1fa6\u1fae',
  '\u1fa7\u1faf',
  '\u1fb3\u1fbc',
  '\u1fc3\u1fcc',
  '\u1ff3\u1ffc',
].map((family) => [...family].map((c) => c.codePointAt(0)!));
const UNCASED_IN_THE_ORG = new Set([0xa7ce, 0xa7cf, 0xa7d2, 0xa7d3, 0xa7d4, 0xa7d5]);
const SHARP_S = 0xdf;
const CAPITAL_SHARP_S = 0x1e9e;
const APART_IN_JS = /[\u0130\u0131\u017f\u03f4\u1e9e\u2126\u212a\u212b]/;

let folds: Map<string, number[]> | undefined;

function foldKey(c: string): string {
  const upper = c.toUpperCase().length === 1 ? c.toUpperCase() : c;
  const lower = upper.toLowerCase();
  return lower.length === 1 ? lower : upper;
}

function foldFamilies(): Map<string, number[]> {
  if (folds) return folds;
  folds = new Map();
  for (let code = 0; code <= 0x1ffff; code++) {
    const c = String.fromCodePoint(code);
    if (c.toUpperCase() === c && c.toLowerCase() === c) continue;
    const key = foldKey(c);
    const family = folds.get(key);
    if (family) family.push(code);
    else folds.set(key, [code]);
  }
  return folds;
}

const simplyCased = (code: number): boolean => {
  const c = String.fromCodePoint(code);
  return code <= 0xffff && c.toUpperCase().length === 1 && c.toLowerCase().length === 1;
};

export function otherCases(loc: SourceLoc | undefined, pattern: string, code: number, unicode: boolean): number[] {
  const asciiLetter = (code | 32) >= 0x61 && (code | 32) <= 0x7a;
  if (!unicode) return asciiLetter ? [code ^ 32] : [];
  const recorded = RECORDED_FAMILIES.find((family) => family.includes(code));
  if (recorded) return recorded.filter((other) => other !== code);
  if (code === SHARP_S || UNCASED_IN_THE_ORG.has(code)) return [];
  if (code === CAPITAL_SHARP_S) return [SHARP_S];
  const c = String.fromCodePoint(code);
  const uncased = c.toUpperCase() === c && c.toLowerCase() === c;
  const family = foldFamilies().get(foldKey(c)) ?? [code];
  if (family.length === 1 && (uncased || code <= 0xffff)) return [];
  if (family.length === 2 && family.every(simplyCased)) return family.filter((other) => other !== code);
  throw gap(loc, pattern, `(?iu) matching of U+${code.toString(16).toUpperCase().padStart(4, '0')}`);
}

export function jsFold(c: string, unicodeFlag: boolean): string {
  const upper = c.toUpperCase();
  if (unicodeFlag) {
    const folded = upper.toLowerCase();
    return folded.length === 1 && c !== '\u0131' ? folded : c;
  }
  return upper.length !== 1 || (c > '\x7f' && upper <= '\x7f') ? c : upper;
}

const asciiLower = (c: string): string => (c >= 'A' && c <= 'Z' ? c.toLowerCase() : c);

function mixesCaseBeyondAscii(input: string, unicodeFlag: boolean): boolean {
  if (!/[^\x00-\x7f]/.test(input)) return false;
  const seen = new Map<string, string>();
  for (const c of input) {
    const folded = jsFold(c, unicodeFlag);
    const before = seen.get(folded);
    if (before === undefined) seen.set(folded, asciiLower(c));
    else if (before !== asciiLower(c)) return true;
  }
  return false;
}

const foldsApartInUnicode = (input: string): boolean => APART_IN_JS.test(input) || [...input].some((c) => c !== '\u00df' && c.toUpperCase().length > 1);

const SURROGATE_PAIR = /[\ud800-\udbff][\udc00-\udfff]/;

export function checkCase(loc: SourceLoc | undefined, t: Translated, input: string): void {
  if (t.anyCase && t.splitsPairs && !/[uv]/.test(t.flags) && SURROGATE_PAIR.test(input)) {
    throw gap(loc, t.pattern, 'case-insensitive matching of emoji and other characters above U+FFFF');
  }
  if ((t.asciiRefs && mixesCaseBeyondAscii(input, /[uv]/.test(t.flags))) || (t.unicodeRefs && foldsApartInUnicode(input))) {
    throw gap(loc, t.pattern, 'a case-insensitive backreference over non-ASCII text that differs in case');
  }
}
