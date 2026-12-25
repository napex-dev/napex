// System.JSONParser and System.JSONToken: the pull parser class over json-lexer.ts, with its value getters, skipChildren and readValueAs.
import {
  ApexException,
  NotImplementedError,
  blobValue,
  boolean,
  dateValue,
  datetimeValue,
  decimal,
  defineNativeClasses,
  double,
  integer,
  long,
  nullPointer,
  string,
  timeValue,
  type NativeContext,
  type NativeInstanceMethod,
  type SourceLoc,
  type Value,
} from '@napex/apex-model';
import { jsonError, parse, Lexer, type Token, type TokenType, parseIsoDate, parseIsoDatetime, parseIsoTime } from '@napex/apex-values';
import { parseDecimal, typed, typeOf } from './json-typed.ts';
import { toId } from '../system/id.ts';

const PARSER = 'JSONParser';
const TOKEN = 'JSONToken';

const TOKENS = [
  'NOT_AVAILABLE',
  'START_OBJECT',
  'END_OBJECT',
  'START_ARRAY',
  'END_ARRAY',
  'FIELD_NAME',
  'VALUE_EMBEDDED_OBJECT',
  'VALUE_STRING',
  'VALUE_NUMBER_INT',
  'VALUE_NUMBER_FLOAT',
  'VALUE_TRUE',
  'VALUE_FALSE',
  'VALUE_NULL',
];

const INT_RANGE = '(-2147483648 - 2147483647)';
const LONG_RANGE = '(-9223372036854775808 - 9223372036854775807)';

const lexerOf = (self: Value): Lexer => (self as { v: { native: Lexer } }).v.native;

function currentOf(lx: Lexer, ctx: NativeContext): Token {
  if (!lx.current) throw new NotImplementedError('a JSONParser value getter without a current token', ctx.loc);
  if (lx.current.error) throw lx.current.error;
  return lx.current;
}

function located(lx: Lexer, ctx: NativeContext, t: Token, message: string): ApexException {
  if (lx.src.includes('\n')) throw new NotImplementedError('the location of a JSON error in text of several lines', ctx.loc);
  return jsonError(`${message} at input location [1,${t.end + 1}]`);
}

function numberOf(lx: Lexer, ctx: NativeContext): Token {
  const t = currentOf(lx, ctx);
  if (t.type === 'VALUE_NUMBER_INT' || t.type === 'VALUE_NUMBER_FLOAT') return t;
  if (t.type === 'START_OBJECT' || t.type === 'START_ARRAY' || t.type === 'END_OBJECT' || t.type === 'END_ARRAY' || t.type === 'FIELD_NAME') {
    throw new NotImplementedError(`a numeric JSONParser getter on ${t.type}`, ctx.loc);
  }
  throw located(lx, ctx, t, `Current token (${t.type}) not numeric, can not use numeric value accessors`);
}

function whole(lx: Lexer, ctx: NativeContext, bits: 'int' | 'long'): bigint {
  const t = numberOf(lx, ctx);
  const [min, max, range] = bits === 'int' ? [-(2n ** 31n), 2n ** 31n - 1n, INT_RANGE] : [-(2n ** 63n), 2n ** 63n - 1n, LONG_RANGE];
  const outOfRange = (suffix: string) => located(lx, ctx, t, `Numeric value (${t.text}) out of range of ${bits}${suffix}`);
  if (t.type === 'VALUE_NUMBER_INT') {
    const v = BigInt(t.text);
    if (v < min || v > max) throw outOfRange('');
    return v;
  }
  const approx = Number(t.text);
  if (!Number.isFinite(approx) || approx < Number(min) || approx > Number(max)) throw outOfRange(` ${range}`);
  const d = parseDecimal(t.text);
  const shifted = d.scale >= 0 ? d.unscaled / 10n ** BigInt(d.scale) : d.unscaled * 10n ** BigInt(-d.scale);
  if (shifted < min || shifted > max) throw outOfRange(` ${range}`);
  return shifted;
}

function stringOf(lx: Lexer, ctx: NativeContext, what: string): string {
  const t = currentOf(lx, ctx);
  if (t.type !== 'VALUE_STRING') throw new NotImplementedError(`${what} on ${t.type}`, ctx.loc);
  return t.text;
}

function temporal(lx: Lexer, ctx: NativeContext, what: string, parseText: (text: string) => number | undefined): number {
  const text = stringOf(lx, ctx, what);
  const key = parseText(text);
  if (key === undefined) throw new NotImplementedError(`${what} of '${text}': the org's message is not recorded`, ctx.loc);
  return key;
}

function subtree(lx: Lexer, ctx: NativeContext): string {
  if (!lx.current) lx.next();
  const t = lx.current;
  if (!t) throw new NotImplementedError('readValueAs at the end of the text', ctx.loc);
  if (t.error) throw t.error;
  if (t.type === 'FIELD_NAME' || t.type === 'END_OBJECT' || t.type === 'END_ARRAY') throw new NotImplementedError(`readValueAs on ${t.type}`, ctx.loc);
  const start = t.start;
  if (t.type === 'START_OBJECT' || t.type === 'START_ARRAY') {
    skipChildren(lx);
    const text = lx.src.slice(start, lx.current!.end);
    lx.current = null;
    return text;
  }
  return lx.src.slice(start, t.end);
}

function skipChildren(lx: Lexer): void {
  if (lx.current?.type !== 'START_OBJECT' && lx.current?.type !== 'START_ARRAY') return;
  let depth = 1;
  while (depth > 0) {
    const t = lx.next();
    if (!t) return;
    if (t.type === 'START_OBJECT' || t.type === 'START_ARRAY') depth++;
    else if (t.type === 'END_OBJECT' || t.type === 'END_ARRAY') depth--;
  }
}

export const jsonParserClasses = defineNativeClasses({
  name: 'apex-classes/json-parser',
  register(r) {
    const method = (params: string[], returns: string, impl: NativeInstanceMethod['impl']): NativeInstanceMethod => ({ params, returns, impl });
    const tokenValue = (ctx: NativeContext, t: TokenType | undefined): Value => (t ? ctx.enumValue(TOKEN, t) : null);
    const readAs = (strict: boolean) =>
      method(['System.Type'], 'Object', (ctx, self, [t]) => {
        if (t === null || t === undefined) throw nullPointer();
        const lx = lexerOf(self);
        const text = subtree(lx, ctx);
        return typed(ctx, parse(ctx, string(text)), typeOf(ctx, t), strict);
      });
    r.defineClass(TOKEN, { namespace: 'System', enumValues: TOKENS });
    r.defineClass(PARSER, {
      namespace: 'System',
      instance: {
        nextToken: method([], TOKEN, (ctx, self) => tokenValue(ctx, lexerOf(self).next()?.type)),
        nextValue: method([], TOKEN, (ctx, self) => {
          const lx = lexerOf(self);
          let t = lx.next();
          if (t?.type === 'FIELD_NAME') t = lx.next();
          return tokenValue(ctx, t?.type);
        }),
        hasCurrentToken: method([], 'Boolean', (_, self) => boolean(lexerOf(self).current !== null)),
        getCurrentToken: method([], TOKEN, (ctx, self) => tokenValue(ctx, lexerOf(self).current?.type)),
        clearCurrentToken: method([], 'void', (_, self) => {
          lexerOf(self).clear();
          return null;
        }),
        getCurrentName: method([], 'String', (_, self) => {
          const name = lexerOf(self).currentName();
          return name === null ? null : string(name);
        }),
        getText: method([], 'String', (ctx, self) => {
          const lx = lexerOf(self);
          return lx.current ? string(currentOf(lx, ctx).text) : null;
        }),
        skipChildren: method([], 'void', (_, self) => {
          skipChildren(lexerOf(self));
          return null;
        }),
        getIntegerValue: method([], 'Integer', (ctx, self) => integer(Number(whole(lexerOf(self), ctx, 'int')))),
        getLongValue: method([], 'Long', (ctx, self) => long(whole(lexerOf(self), ctx, 'long'))),
        getDecimalValue: method([], 'Decimal', (ctx, self) => decimal(parseDecimal(numberOf(lexerOf(self), ctx).text))),
        getDoubleValue: method([], 'Double', (ctx, self) => double(Number(numberOf(lexerOf(self), ctx).text))),
        getBooleanValue: method([], 'Boolean', (ctx, self) => {
          const lx = lexerOf(self);
          const t = currentOf(lx, ctx);
          if (t.type === 'VALUE_TRUE' || t.type === 'VALUE_FALSE') return boolean(t.type === 'VALUE_TRUE');
          if (t.type === 'START_OBJECT' || t.type === 'START_ARRAY' || t.type === 'END_OBJECT' || t.type === 'END_ARRAY' || t.type === 'FIELD_NAME') {
            throw new NotImplementedError(`getBooleanValue on ${t.type}`, ctx.loc);
          }
          throw located(lx, ctx, t, `Current token (${t.type}) not of boolean type`);
        }),
        getDateValue: method([], 'Date', (ctx, self) => dateValue(temporal(lexerOf(self), ctx, 'getDateValue', parseIsoDate))),
        getDateTimeValue: method([], 'Datetime', (ctx, self) => datetimeValue(temporal(lexerOf(self), ctx, 'getDateTimeValue', parseIsoDatetime))),
        getTimeValue: method([], 'Time', (ctx, self) => timeValue(temporal(lexerOf(self), ctx, 'getTimeValue', parseIsoTime))),
        getIdValue: method([], 'Id', (ctx, self) => toId(string(currentOf(lexerOf(self), ctx).text))),
        getBlobValue: method([], 'Blob', (ctx, self) => {
          const text = stringOf(lexerOf(self), ctx, 'getBlobValue');
          if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(text)) throw new NotImplementedError('getBlobValue of text that is not base64', ctx.loc);
          return blobValue(Buffer.from(text, 'base64'));
        }),
        readValueAs: readAs(false),
        readValueAsStrict: readAs(true),
      },
    });
    r.defineClass('JSON', {
      namespace: 'System',
      statics: {
        createParser: {
          params: ['String'],
          returns: PARSER,
          impl: (ctx: NativeContext, [text]: Value[]) => {
            if (text === null || text === undefined) throw new ApexException('System.NullPointerException', 'null input to JSON parser');
            return ctx.newObject({ name: PARSER, args: [] }, new Lexer((text as { v: string }).v, ctx.loc as SourceLoc | undefined));
          },
        },
      },
    });
  },
});
