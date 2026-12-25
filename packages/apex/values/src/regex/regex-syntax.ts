// Java regular expression syntax helpers: the org's error messages, safe escapes and \p{...} property classes.
import { ApexException, NotImplementedError, type SourceLoc } from '@napex/apex-model';

export const WS = ' \\t\\n\\x0B\\f\\r';
export const HSPACE = ' \\t\\xA0\\u1680\\u180e\\u2000-\\u200a\\u202f\\u205f\\u3000';
export const VSPACE = '\\n\\x0B\\f\\r\\x85\\u2028\\u2029';
export const TERMINATORS = '\\n\\r\\u0085\\u2028\\u2029';

const POSIX: Record<string, string> = {
  Alpha: 'a-zA-Z',
  Digit: '0-9',
  Alnum: 'a-zA-Z0-9',
  Upper: 'A-Z',
  Lower: 'a-z',
  Punct: '!-\\/:-@\\[-`{-~',
  Space: WS,
  XDigit: '0-9a-fA-F',
  Blank: ' \\t',
  Cntrl: '\\x00-\\x1F\\x7F',
  Graph: '!-~',
  Print: ' -~',
  ASCII: '\\x00-\\x7F',
};
const JAVA_PROPERTY: Record<string, string> = {
  javaLowerCase: 'Lowercase',
  javaUpperCase: 'Uppercase',
  javaLetter: 'L',
  javaDigit: 'Nd',
  IsAlphabetic: 'Alphabetic',
  IsLetter: 'L',
  IsDigit: 'Nd',
  IsUppercase: 'Uppercase',
  IsLowercase: 'Lowercase',
};

export const invalid = (pattern: string, desc: string, index: number): ApexException =>
  new ApexException(
    'System.StringException',
    `Invalid regex: ${desc} near index ${index}\n${pattern}${index >= 0 && index < pattern.length ? `\n${' '.repeat(index)}^` : ''}`,
  );

export const gap = (loc: SourceLoc | undefined, pattern: string, why: string): NotImplementedError =>
  new NotImplementedError(`the Java regular expression /${pattern}/ (${why})`, loc);

export function lit(c: string): string {
  if (/[\\^$.*+?()[\]{}|/]/.test(c)) return `\\${c}`;
  if (/[\w]/.test(c) || c.charCodeAt(0) > 0x7e) return c;
  return `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`;
}

export function property(name: string): { posix: string } | { unicode: string } | undefined {
  if (POSIX[name] !== undefined) return { posix: POSIX[name]! };
  if (JAVA_PROPERTY[name] !== undefined) return { unicode: JAVA_PROPERTY[name]! };
  if (/^[LMNPSZC][a-z]?$/.test(name)) return { unicode: name };
  return undefined;
}
