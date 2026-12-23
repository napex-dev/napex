// The token stream behind JSONParser (cases jsonstream/008-009, 012-013): Jackson's tokens, laziness and
// error messages. A malformed input stops where the org stops, with its message; a message the org
// builds from a random object id, or one not recorded, stays a loud gap.

import { ApexException, NotImplementedError, type SourceLoc } from '@napex/plugin-api';
import { scanNumber } from './json-number.ts';
import { isDigit, isIdentifier, SIMPLE_ESCAPES } from './json-chars.ts';
import { jsonError } from './json-read.ts';

export type TokenType =
  | 'START_OBJECT'
  | 'END_OBJECT'
  | 'START_ARRAY'
  | 'END_ARRAY'
  | 'FIELD_NAME'
  | 'VALUE_STRING'
  | 'VALUE_NUMBER_INT'
  | 'VALUE_NUMBER_FLOAT'
  | 'VALUE_TRUE'
  | 'VALUE_FALSE'
  | 'VALUE_NULL';

export interface Token {
  type: TokenType;
  /** The text getText gives: a string's content, a number as written, `{`. */
  text: string;
  /** Where it sits in the source: `[start, end)`. */
  start: number;
  end: number;
  /** A string's malformed rest: the org reports it when the parser moves on or reads the text. */
  error?: ApexException;
}

interface Open {
  kind: 'object' | 'array';
  phase: 'first' | 'afterValue' | 'afterComma';
  name: string | null;
}

const VALUE_EXPECTED = "expected a valid value (number, String, array, object, 'true', 'false' or 'null')";
const LITERALS: Record<string, [TokenType, string]> = { t: ['VALUE_TRUE', 'true'], f: ['VALUE_FALSE', 'false'], n: ['VALUE_NULL', 'null'] };

export class Lexer {
  /** The current token: what getCurrentToken reports; null before the first, after the last and after clearCurrentToken. */
  current: Token | null = null;
  readonly stack: Open[] = [];
  private i = 0;
  private queued: Token | null = null;

  readonly src: string;
  private readonly loc: SourceLoc | undefined;

  constructor(src: string, loc: SourceLoc | undefined) {
    this.src = src;
    this.loc = loc;
  }

  /** `at input location [line,column]`; a column on a later line is not recorded. */
  fail(message: string, column: number): never {
    if (this.src.includes('\n')) throw new NotImplementedError('the location of a JSON error in text of several lines', this.loc);
    throw jsonError(`${message} at input location [1,${column}]`);
  }
  private gap(what: string): never {
    throw new NotImplementedError(`JSONParser error: ${what} (the org's message is not recorded, or holds a random object id)`, this.loc);
  }
  /** Reaching the end of the text: the org counts the column as twice the length plus one. */
  private eof(message: string): never {
    return this.fail(message, 2 * this.src.length + 1);
  }
  private unexpected(at: number, what: string): never {
    const c = this.src[at]!;
    return this.fail(`Unexpected character ('${c}' (code ${c.codePointAt(0)})): ${what}`, at + 2);
  }
  private ws(): void {
    while (this.i < this.src.length && ' \t\r\n'.includes(this.src[this.i]!)) this.i++;
  }

  /** The field name of the object that holds the current token, as getCurrentName gives it. */
  currentName(): string | null {
    const t = this.current;
    const owner = t?.type === 'START_OBJECT' || t?.type === 'START_ARRAY' ? this.stack[this.stack.length - 2] : this.stack[this.stack.length - 1];
    return owner?.kind === 'object' ? owner.name : null;
  }

  /**
   * clearCurrentToken. Clearing a field name drops the value read ahead with it (case jsonstream/009), which
   * is recorded for a number or literal only.
   */
  clear(): void {
    if (this.current?.type === 'FIELD_NAME' && this.queued) {
      if (this.queued.type === 'VALUE_STRING' || this.queued.type === 'START_OBJECT' || this.queued.type === 'START_ARRAY') this.gap('clearCurrentToken on a field name before a string, object or array');
      this.queued = null;
    }
    this.current = null;
  }

  /** The next token, or null at the end of the text. */
  next(): Token | null {
    if (this.current?.error) throw this.current.error;
    if (this.queued) {
      const t = this.queued;
      this.queued = null;
      return this.emit(t);
    }
    this.ws();
    const top = this.stack[this.stack.length - 1];
    if (!top) {
      if (this.i >= this.src.length) return (this.current = null);
      return this.emit(this.scan('root'));
    }
    return top.kind === 'array' ? this.inArray(top) : this.inObject(top);
  }

  private emit(t: Token): Token {
    const top = this.stack[this.stack.length - 1];
    if (t.type === 'END_OBJECT' || t.type === 'END_ARRAY') this.stack.pop();
    else if (t.type !== 'FIELD_NAME') {
      if (top) top.phase = 'afterValue';
      if (t.type === 'START_OBJECT') this.stack.push({ kind: 'object', phase: 'first', name: null });
      if (t.type === 'START_ARRAY') this.stack.push({ kind: 'array', phase: 'first', name: null });
    }
    return (this.current = t);
  }

  private end(type: 'END_OBJECT' | 'END_ARRAY'): Token {
    const t = { type, text: type === 'END_OBJECT' ? '}' : ']', start: this.i, end: this.i + 1 };
    this.i++;
    return this.emit(t);
  }

  private inArray(top: Open): Token {
    if (this.i >= this.src.length) this.gap('the end of an array');
    let c = this.src[this.i]!;
    if (c === ']') {
      if (top.phase === 'afterComma') this.unexpected(this.i, 'expected a value');
      return this.end('END_ARRAY');
    }
    if (top.phase === 'afterValue') {
      if (c === '}') this.gap('a close marker that does not match');
      if (c !== ',') this.unexpected(this.i, 'was expecting comma to separate ARRAY entries');
      this.i++;
      top.phase = 'afterComma';
      this.ws();
      if (this.i >= this.src.length) this.gap('the end of an array');
      c = this.src[this.i]!;
      if (c === ']') this.unexpected(this.i, 'expected a value');
    }
    return this.emit(this.scan('array'));
  }

  private inObject(top: Open): Token {
    if (top.phase === 'afterValue') {
      if (this.i >= this.src.length) this.gap('the end of an object');
      const c = this.src[this.i]!;
      if (c === '}') return this.end('END_OBJECT');
      if (c !== ',') this.gap('a character after an object entry');
      this.i++;
      top.phase = 'afterComma';
      this.ws();
    } else if (top.phase === 'first') {
      if (this.i >= this.src.length) this.gap('the end of an object');
      if (this.src[this.i] === '}') return this.end('END_OBJECT');
    }
    if (this.i >= this.src.length) this.eof('Unexpected end-of-input within/between OBJECT entries');
    if (this.src[this.i] !== '"') this.unexpected(this.i, 'was expecting double-quote to start field name');
    const nameTok = this.string();
    if (nameTok.error) this.gap('a malformed field name');
    this.ws();
    if (this.i >= this.src.length) this.eof('Unexpected end-of-input within/between OBJECT entries');
    if (this.src[this.i] !== ':') this.unexpected(this.i, 'was expecting a colon to separate field name and value');
    this.i++;
    this.ws();
    if (this.i >= this.src.length) this.eof('Unexpected end-of-input within/between OBJECT entries');
    // The value after a name is read before the name is reported: a bad literal or number stops there.
    this.queued = this.scan('afterName');
    top.name = nameTok.text;
    top.phase = 'afterValue';
    return this.emit({ type: 'FIELD_NAME', text: nameTok.text, start: nameTok.start, end: nameTok.end });
  }

  /** Reads one value's first token, without opening or closing anything. */
  private scan(where: 'root' | 'array' | 'afterName'): Token {
    const c = this.src[this.i]!;
    const start = this.i;
    if (c === '{' || c === '[') {
      this.i++;
      return { type: c === '{' ? 'START_OBJECT' : 'START_ARRAY', text: c, start, end: this.i };
    }
    if (c === '"') return this.string();
    if (c === '-' || isDigit(c)) return this.number();
    const literal = LITERALS[c];
    if (literal) return this.literal(literal[0], literal[1]);
    if (c === '}' || c === ']') this.gap(`a close marker where a value belongs (${where})`);
    if (isIdentifier(c)) this.gap('an unquoted word');
    return this.unexpected(this.i, VALUE_EXPECTED);
  }

  private literal(type: TokenType, word: string): Token {
    const start = this.i;
    for (let k = 0; k < word.length; k++) {
      const at = start + k;
      if (at >= this.src.length) this.eof('Unexpected end-of-input in a value');
      if (this.src[at] !== word[k]) {
        let j = start;
        while (isIdentifier(this.src[j])) j++;
        const column = j >= this.src.length ? 2 * this.src.length + 1 : j + 1;
        return this.fail(`Unrecognized token '${this.src.slice(start, j)}': was expecting `, column);
      }
    }
    this.i = start + word.length;
    if (isIdentifier(this.src[this.i])) this.gap('a word running on after a literal');
    return { type, text: word, start, end: this.i };
  }

  private number(): Token {
    const start = this.i;
    // The reader stands where the scan stopped when it reports.
    const at = (i: number): void => void (this.i = i);
    const { end, float } = scanNumber(this.src, start, {
      minusWithoutDigit: (i, atEnd) => (at(i), atEnd ? this.eof('Unexpected end-of-inputNo digit following minus sign') : this.gap('a minus sign without a digit')),
      leadingZero: (i, afterMinus) => (at(i), this.fail('Invalid numeric value: Leading zeroes not allowed', afterMinus ? this.gap('a leading zero after a minus sign') : i + 2)),
      pointWithoutDigit: (i, atEnd) => (at(i), atEnd ? this.eof("Unexpected character ('.' (code 46)) in numeric value: Decimal point not followed by a digit") : this.gap('a decimal point without a digit')),
      exponentWithoutDigit: (i) => (at(i), this.gap('an exponent without a digit')),
      trailingText: (i) => (at(i), this.gap('text running on after a number')),
    });
    this.i = end;
    return { type: float ? 'VALUE_NUMBER_FLOAT' : 'VALUE_NUMBER_INT', text: this.src.slice(start, end), start, end };
  }

  /** A string from its opening quote. A malformed one is a token with an `error`, as the org reports it late. */
  private string(): Token {
    const s = this.src;
    const start = this.i;
    this.i++;
    let out = '';
    const broken = (error: ApexException): Token => ({ type: 'VALUE_STRING', text: '', start, end: s.length, error });
    for (;;) {
      if (this.i >= s.length) return broken(this.catching(() => this.eof('Unexpected end-of-input: was expecting closing quote for a string value')));
      const c = s[this.i++]!;
      if (c === '"') return { type: 'VALUE_STRING', text: out, start, end: this.i };
      if (c.charCodeAt(0) < 0x20) this.gap('a control character in a string');
      if (c !== '\\') {
        out += c;
        continue;
      }
      if (this.i >= s.length) this.gap('a backslash at the end');
      const e = s[this.i++]!;
      if (SIMPLE_ESCAPES[e] !== undefined) out += SIMPLE_ESCAPES[e];
      else if (e === 'u') {
        let code = 0;
        for (let k = 0; k < 4; k++) {
          const h = s[this.i];
          if (h === undefined) this.gap('a unicode escape cut short');
          if (!/[0-9a-fA-F]/.test(h!)) return broken(this.catching(() => this.unexpected(this.i, 'expected a hex-digit for character escape sequence')));
          code = code * 16 + parseInt(h!, 16);
          this.i++;
        }
        out += String.fromCharCode(code);
      } else return broken(this.catching(() => this.fail(`Unrecognized character escape '${e}' (code ${e.codePointAt(0)})`, this.i + 1)));
    }
  }

  private catching(fn: () => never): ApexException {
    try {
      return fn();
    } catch (e) {
      if (e instanceof ApexException) return e;
      throw e;
    }
  }
}
