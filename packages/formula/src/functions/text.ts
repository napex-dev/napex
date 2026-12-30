// The formula text functions (BEGINS, CONTAINS, LEFT, LPAD, REGEX, SUBSTITUTE, TEXT...), registered with the function registry; the text they build is in text-helpers.ts.

import { RE2JS } from 're2js';
import { MAX_REGEX_INPUT, MAX_REGEX_PATTERN, MAX_REGEX_PROGRAM, MAX_TEXT } from '../limits.ts';
import { FunctionRegistry, type FunctionContext } from './registry.ts';
import { FormulaError } from '../evaluator/errors.ts';
import { toNumber, toText, isSfTime, isDate } from '../evaluator/coercion.ts';
import type { FormulaValue } from '../evaluator/context.ts';
import { getPicklistFieldName, isMultipicklistValue, isPicklistValue } from '../evaluator/schema.ts';
import { assertPadLength, buildPad, caseSafeId, formatDateValue, formatNumber, formatSfTime, htmlEncode, htmlUrl, jsEncode, substitutedLength, unicodeEscape } from './text-helpers.ts';
import { refuseQuotientText } from '../evaluator/quotients.ts';

export function registerTextFunctions(registry: FunctionRegistry): void {
  registry.register('BEGINS', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 2)
      throw new FormulaError("Incorrect number of parameters for function 'BEGINS()'. Expected 2, received " + ctx.args.length);
    const search = toText(ctx.evaluate(ctx.args[1]!));
    if (search === null || search === '') return true;
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null || text === '') return null;
    return text.startsWith(search);
  });

  registry.register('BR', (_ctx: FunctionContext): FormulaValue => {
    if (_ctx.args.length !== 0)
      throw new FormulaError("Incorrect number of parameters for function 'BR()'. Expected 0, received " + _ctx.args.length);
    return '<br>';
  });

  registry.register('CASESAFEID', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'CASESAFEID()'. Expected 1, received " + ctx.args.length);
    const id = toText(ctx.evaluate(ctx.args[0]!));
    if (id === null) return null;
    return caseSafeId(id);
  });

  registry.register('CONTAINS', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 2)
      throw new FormulaError("Incorrect number of parameters for function 'CONTAINS()'. Expected 2, received " + ctx.args.length);
    const search = toText(ctx.evaluate(ctx.args[1]!));
    if (search === null || search === '') return true;
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null || text === '') return null;
    return text.includes(search);
  });

  registry.register('FIND', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length < 2 || ctx.args.length > 3)
      throw new FormulaError("Incorrect number of parameters for function 'FIND()'. Expected 2-3, received " + ctx.args.length);
    const searchVal = ctx.evaluate(ctx.args[0]!);
    const textVal = ctx.evaluate(ctx.args[1]!);
    if (searchVal === null) return 0;
    if (textVal === null) return 0;
    const searchStr = toText(searchVal) ?? '';
    const textStr = toText(textVal);
    if (textStr === null) return 0;
    const startPos = ctx.args.length > 2 ? (toNumber(ctx.evaluate(ctx.args[2]!)) ?? 1) : 1;
    const idx = textStr.indexOf(searchStr, startPos - 1);
    return idx === -1 ? 0 : idx + 1;
  });

  registry.register('GETSESSIONID', (_ctx: FunctionContext): FormulaValue => {
    if (_ctx.args.length !== 0)
      throw new FormulaError("Incorrect number of parameters for function 'GETSESSIONID()'. Expected 0, received " + _ctx.args.length);
    return '';
  });

  registry.register('HTMLENCODE', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'HTMLENCODE()'. Expected 1, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null) return null;
    return htmlEncode(text);
  });

  registry.register('HYPERLINK', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length < 2 || ctx.args.length > 3)
      throw new FormulaError("Incorrect number of parameters for function 'HYPERLINK()'. Expected 2-3, received " + ctx.args.length);
    const url = toText(ctx.evaluate(ctx.args[0]!));
    if (url === null) return null;
    const label = toText(ctx.evaluate(ctx.args[1]!)) ?? '';
    const target = (ctx.args.length > 2 ? (toText(ctx.evaluate(ctx.args[2]!)) ?? '') : '').toLowerCase() || '_blank';
    if (!['_blank', '_self', '_parent', '_top'].includes(target)) throw new FormulaError('Invalid HYPERLINK target');
    return `<a href="${htmlUrl(url, true)}" target="${target}">${htmlEncode(label)}</a>`;
  });

  registry.register('IMAGE', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length < 2 || ctx.args.length > 4)
      throw new FormulaError("Incorrect number of parameters for function 'IMAGE()'. Expected 2-4, received " + ctx.args.length);
    const url = toText(ctx.evaluate(ctx.args[0]!));
    if (url === null) return null;
    const alt = toText(ctx.evaluate(ctx.args[1]!)) ?? '';
    let tag = `<img src="${htmlUrl(url)}" alt="${htmlEncode(alt)}"`;
    const height = ctx.args.length > 2 ? toNumber(ctx.evaluate(ctx.args[2]!)) : null;
    const width = ctx.args.length > 3 ? toNumber(ctx.evaluate(ctx.args[3]!)) : null;
    if (height !== null) tag += ` height="${height}"`;
    if (width !== null) tag += ` width="${width}"`;
    return tag + '>';
  });

  registry.register('INCLUDES', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 2)
      throw new FormulaError("Incorrect number of parameters for function 'INCLUDES()'. Expected 2, received " + ctx.args.length);
    const field = ctx.evaluate(ctx.args[0]!);
    const value = (toText(ctx.evaluate(ctx.args[1]!)) ?? '').toLowerCase();
    if (field === null) return false;
    if (isPicklistValue(field)) {
      throw new FormulaError(`Field ${getPicklistFieldName(field)} is a picklist field. Picklist fields are only supported in certain functions.`);
    }
    if (!isMultipicklistValue(field)) throw new FormulaError("Incorrect parameter type for function 'INCLUDES()'. Expected Picklist, received Text");
    return String(field).split(';').some(s => s.trim().toLowerCase() === value);
  });

  registry.register('ISPICKVAL', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 2)
      throw new FormulaError("Incorrect number of parameters for function 'ISPICKVAL()'. Expected 2, received " + ctx.args.length);
    const picklist = toText(ctx.evaluate(ctx.args[0]!)) ?? '';
    const value = toText(ctx.evaluate(ctx.args[1]!)) ?? '';
    return picklist === value;
  });

  registry.register('JSENCODE', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'JSENCODE()'. Expected 1, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null) return null;
    return jsEncode(text).replace(/[<>&]/g, unicodeEscape);
  });

  registry.register('JSINHTMLENCODE', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'JSINHTMLENCODE()'. Expected 1, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null) return null;
    return htmlEncode(jsEncode(text));
  });

  registry.register('LEFT', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 2)
      throw new FormulaError("Incorrect number of parameters for function 'LEFT()'. Expected 2, received " + ctx.args.length);
    const n = toNumber(ctx.evaluate(ctx.args[1]!));
    if (n === null || n <= 0) return null;
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null || text === '') return null;
    return text.substring(0, n);
  });

  registry.register('LEN', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'LEN()'. Expected 1, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null) return 0;
    return text.length;
  });

  registry.register('REVERSE', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'REVERSE()'. Expected 1, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null) return null;
    return Array.from(text).reverse().join('');
  });

  registry.register('LOWER', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'LOWER()'. Expected 1, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null) return null;
    return text.toLowerCase();
  });

  registry.register('LPAD', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length < 2 || ctx.args.length > 3)
      throw new FormulaError("Incorrect number of parameters for function 'LPAD()'. Expected 2-3, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null) return null;
    const length = toNumber(ctx.evaluate(ctx.args[1]!));
    if (length === null || length <= 0) return null;
    const padStr = ctx.args.length > 2 ? (toText(ctx.evaluate(ctx.args[2]!)) ?? ' ') : ' ';
    if (text.length >= length) return text.substring(0, length);
    assertPadLength('LPAD', length);
    return buildPad(padStr, length - text.length) + text;
  });

  registry.register('MID', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 3)
      throw new FormulaError("Incorrect number of parameters for function 'MID()'. Expected 3, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null || text === '') return null;
    const startRaw = toNumber(ctx.evaluate(ctx.args[1]!));
    if (startRaw === null) return null;
    const length = toNumber(ctx.evaluate(ctx.args[2]!));
    if (length === null || length <= 0) return null;
    let start = startRaw;
    if (start < 1) start = 1;
    const startIdx = start - 1;
    if (startIdx >= text.length) return null;
    const result = text.substring(startIdx, startIdx + length);
    return result === '' ? null : result;
  });

  registry.register('RIGHT', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 2)
      throw new FormulaError("Incorrect number of parameters for function 'RIGHT()'. Expected 2, received " + ctx.args.length);
    const n = toNumber(ctx.evaluate(ctx.args[1]!));
    if (n === null || n <= 0) return null;
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null || text === '') return null;
    if (n >= text.length) return text;
    return text.substring(text.length - n);
  });

  registry.register('RPAD', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length < 2 || ctx.args.length > 3)
      throw new FormulaError("Incorrect number of parameters for function 'RPAD()'. Expected 2-3, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null) return null;
    const length = toNumber(ctx.evaluate(ctx.args[1]!));
    if (length === null || length <= 0) return null;
    const padStr = ctx.args.length > 2 ? (toText(ctx.evaluate(ctx.args[2]!)) ?? ' ') : ' ';
    if (text.length >= length) return text.substring(0, length);
    assertPadLength('RPAD', length);
    return text + buildPad(padStr, length - text.length);
  });

  registry.register('SUBSTITUTE', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 3)
      throw new FormulaError("Incorrect number of parameters for function 'SUBSTITUTE()'. Expected 3, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null || text === '') return null;
    const oldStr = toText(ctx.evaluate(ctx.args[1]!));
    if (oldStr === null) return null;
    const newStr = toText(ctx.evaluate(ctx.args[2]!)) ?? '';
    if (substitutedLength(text, oldStr, newStr) > MAX_TEXT) throw new FormulaError('SUBSTITUTE exceeds text length limit');
    return text.split(oldStr).join(newStr);
  });

  registry.register('TEXT', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'TEXT()'. Expected 1, received " + ctx.args.length);
    const observed = ctx.observe(ctx.args[0]!);
    const value = observed.value;
    if (value === null) return null;
    refuseQuotientText(observed);
    if (typeof value === 'number') return formatNumber(value);
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    if (isDate(value)) return formatDateValue(value);
    if (isSfTime(value)) return formatSfTime(value);
    if (typeof value === 'string') return value;
    return String(value);
  });

  registry.register('TRIM', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'TRIM()'. Expected 1, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null) return null;
    const trimmed = text.trim();
    return trimmed === '' ? null : trimmed;
  });

  registry.register('UPPER', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'UPPER()'. Expected 1, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null) return null;
    return text.toUpperCase();
  });

  registry.register('URLENCODE', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'URLENCODE()'. Expected 1, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null) return null;
    return encodeURIComponent(text);
  });

  registry.register('VALUE', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'VALUE()'. Expected 1, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null || (ctx.options.flow && text.trim() === '')) return null;
    const n = Number(text);
    if (isNaN(n)) throw new FormulaError(`VALUE: cannot convert "${text}" to number`);
    return n;
  });

  registry.register('CHR', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'CHR()'. Expected 1, received " + ctx.args.length);
    const n = toNumber(ctx.evaluate(ctx.args[0]!));
    if (n === null) return null;
    const code = Math.trunc(n);
    if (code <= 0 || code > 0xffff) return null;
    return String.fromCharCode(code);
  });

  registry.register('ASCII', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'ASCII()'. Expected 1, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null || text === '') return null;
    return text.charCodeAt(0);
  });

  registry.register('INITCAP', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 1)
      throw new FormulaError("Incorrect number of parameters for function 'INITCAP()'. Expected 1, received " + ctx.args.length);
    const text = toText(ctx.evaluate(ctx.args[0]!));
    if (text === null) return null;
    let result = '';
    let capitalize = true;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]!;
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '_') {
        result += ch;
        capitalize = true;
      } else if (capitalize && ch >= 'a' && ch <= 'z') {
        result += ch.toUpperCase();
        capitalize = false;
      } else if (capitalize && ch >= 'A' && ch <= 'Z') {
        result += ch;
        capitalize = false;
      } else if (capitalize) {
        result += ch;
        capitalize = false;
      } else {
        result += ch.toLowerCase();
      }
    }
    return result;
  });

  registry.register('REGEX', (ctx: FunctionContext): FormulaValue => {
    if (ctx.args.length !== 2)
      throw new FormulaError("Incorrect number of parameters for function 'REGEX()'. Expected 2, received " + ctx.args.length);
    const textVal = ctx.evaluate(ctx.args[0]!);
    const patternVal = ctx.evaluate(ctx.args[1]!);
    const t = toText(textVal) ?? '';
    const p = toText(patternVal) ?? '';
    if (p.length > MAX_REGEX_PATTERN || t.length > MAX_REGEX_INPUT) throw new FormulaError('REGEX exceeds pattern or input length limit');
    let regex: RE2JS;
    try {
      regex = RE2JS.compile(p);
    } catch {
      throw new FormulaError('Invalid or unsupported REGEX pattern');
    }
    const programSize = regex.programSize();
    if (programSize > MAX_REGEX_PROGRAM) throw new FormulaError('REGEX exceeds program size limit');
    ctx.chargeRegex(programSize * (t.length + 1));
    return regex.matches(t);
  });
}
