// The String methods that take an index: what each refuses, and how (cases strings/256 to 264).
import { ApexException, NotImplementedError, type SourceLoc } from '@napex/apex-model';

const failure = (message: string) => new ApexException('System.StringException', message);
const badStart = (index: number) => failure(`Starting position out of bounds: ${index}`);

export function substring(text: string, start: number, end = text.length): string {
  if (start < 0 || start > text.length) throw badStart(start);
  if (end < start || end > text.length) throw failure(`Ending position out of bounds: ${end}`);
  return text.slice(start, end);
}

export function mid(text: string, start: number, length: number): string {
  const from = Math.max(start, 0);
  return text.slice(from, from + Math.max(length, 0));
}

export function charAt(text: string, index: number): number {
  if (index < 0 || index >= text.length) throw failure('Specified index is invalid.');
  return text.charCodeAt(index);
}

export function codePointAt(text: string, index: number): number {
  if (index < 0 || index >= text.length) throw badStart(index);
  return text.codePointAt(index)!;
}

export function codePointBefore(text: string, index: number): number {
  if (index < 1 || index > text.length) throw badStart(index);
  return [...text.slice(0, index)].at(-1)!.codePointAt(0)!;
}

export function codePointCount(text: string, start: number, end: number): number {
  if (start < 0 || start > end) throw badStart(start);
  if (end > text.length) throw failure(`End position out of bounds: ${end}`);
  return [...text.slice(start, end)].length;
}

export function offsetByCodePoints(loc: SourceLoc | undefined, text: string, index: number, offset: number): number {
  if (index < 0 || index > text.length) throw badStart(index);
  if (index + offset < 0 || index + offset > text.length) throw failure(`Code point offset out of bounds: ${offset}`);
  const passed = offset < 0 ? [...text.slice(0, index)].reverse() : [...text.slice(index)];
  const steps = Math.abs(offset);
  if (steps > passed.length) throw new NotImplementedError('String.offsetByCodePoints past the last code point of a String with surrogate pairs', loc);
  return index + Math.sign(offset) * passed.slice(0, steps).join('').length;
}

const SURROGATES_START = 0xd800;
const SURROGATES_END = 0xdfff;
const LAST_CHAR = 0xffff;

function charOf(loc: SourceLoc | undefined, code: number): string | null {
  if (code > LAST_CHAR || (code >= SURROGATES_START && code <= SURROGATES_END)) throw new NotImplementedError(`a search of a String for the character ${code}`, loc);
  return code < 0 ? null : String.fromCharCode(code);
}

export function indexOfChar(loc: SourceLoc | undefined, text: string, code: number, start = 0): number {
  const char = charOf(loc, code);
  return char === null ? -1 : text.indexOf(char, start);
}

export function lastIndexOfChar(loc: SourceLoc | undefined, text: string, code: number, start = text.length): number {
  const char = charOf(loc, code);
  return char === null || start < 0 ? -1 : text.lastIndexOf(char, start);
}

const ELLIPSIS = '...';
const MIN_WIDTH = 4;
const MIN_WIDTH_WITH_OFFSET = 7;

export function abbreviate(text: string, width: number, offset = 0): string {
  if (text === '') return text;
  if (width < MIN_WIDTH) throw failure(`Minimum abbreviation width is ${MIN_WIDTH}`);
  if (text.length <= width) return text;
  const kept = width - ELLIPSIS.length;
  const from = Math.min(offset, text.length - kept);
  if (from <= MIN_WIDTH) return text.slice(0, kept) + ELLIPSIS;
  if (width < MIN_WIDTH_WITH_OFFSET) throw failure(`Minimum abbreviation width with offset is ${MIN_WIDTH_WITH_OFFSET}`);
  return ELLIPSIS + (from + kept < text.length ? abbreviate(text.slice(from), kept) : text.slice(-kept));
}
