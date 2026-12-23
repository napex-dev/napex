// Java regular expression syntax helpers: the org's error messages, safe escapes and \p{...} property classes.
import { ApexException, NotImplementedError, type NativeContext } from '@napex/plugin-api';

export const WS = ' \\t\\n\\x0B\\f\\r';
/** Horizontal whitespace, `\h`. */
export const HSPACE = ' \\t\\xA0\\u1680\\u180e\\u2000-\\u200a\\u202f\\u205f\\u3000';
/** Vertical whitespace, `\v`. */
export const VSPACE = '\\n\\x0B\\f\\r\\x85\\u2028\\u2029';
/** Line terminators other than \n, which Java's `.` and `$` also know. */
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
/** `\p{javaX}` names, as the JS Unicode property that holds the same characters. */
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

/** The error a Java pattern syntax mistake raises: the message, the pattern and a caret under the index. */
export const invalid = (pattern: string, desc: string, index: number): ApexException =>
  new ApexException(
    'System.StringException',
    `Invalid regex: ${desc} near index ${index}\n${pattern}${index >= 0 && index < pattern.length ? `\n${' '.repeat(index)}^` : ''}`,
  );

export const gap = (ctx: NativeContext | undefined, pattern: string, why: string): NotImplementedError =>
  new NotImplementedError(`the Java regular expression /${pattern}/ (${why})`, ctx?.loc);

/** A literal character as JS regex source that is valid with and without the `u` flag. */
export function lit(c: string): string {
  if (/[\\^$.*+?()[\]{}|/]/.test(c)) return `\\${c}`;
  if (/[\w]/.test(c) || c.charCodeAt(0) > 0x7e) return c;
  return `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`;
}

/** What `\p{name}` stands for: the body of a class (`posix`) or a Unicode property that needs the `u` flag. */
export function property(name: string): { posix: string } | { unicode: string } | undefined {
  if (POSIX[name] !== undefined) return { posix: POSIX[name]! };
  if (JAVA_PROPERTY[name] !== undefined) return { unicode: JAVA_PROPERTY[name]! };
  if (/^[LMNPSZC][a-z]?$/.test(name)) return { unicode: name };
  return undefined;
}
