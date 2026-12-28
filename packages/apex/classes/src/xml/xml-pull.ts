// The org's forward-only XML parser, one event per call: its events, texts, locations and error messages (cases encoding/029 to 035). What no case shows is a Gap.

export type XmlEventKind = 'START_DOCUMENT' | 'START_ELEMENT' | 'END_ELEMENT' | 'CHARACTERS' | 'COMMENT' | 'PROCESSING_INSTRUCTION' | 'DTD' | 'END_DOCUMENT';

interface XmlName {
  prefix: string;
  local: string;
  ns: string | null;
}

export interface XmlAttribute extends XmlName {
  value: string;
}

interface XmlNamespace {
  prefix: string | null;
  uri: string | null;
}

export interface XmlEvent {
  kind: XmlEventKind;
  name?: XmlName;
  attributes?: XmlAttribute[];
  namespaces?: XmlNamespace[];
  scope?: ReadonlyMap<string, string>;
  text?: string;
  target?: string;
  data?: string;
  at: number | null;
}

export interface XmlPosition {
  line: number;
  column: number;
  afterCarriageReturn: boolean;
}

export class XmlSyntaxError extends Error {
  readonly position: XmlPosition;
  constructor(message: string, position: XmlPosition) {
    super(message);
    this.position = position;
  }
}

export class XmlUnrecorded extends Error {}

export const XML_NAMESPACE = 'http://www.w3.org/XML/1998/namespace';
export const XMLNS_NAMESPACE = 'http://www.w3.org/2000/xmlns/';

const NAMES_SPEC = 'http://www.w3.org/TR/1999/REC-xml-names-19990114';
const PREDEFINED: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const NAME = /[\p{L}_][\p{L}\p{M}\p{N}_.\-·]*/uy;
const INVALID_CHAR = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u;
const DECLARATION = /<\?xml[ \t\r\n]+version[ \t\r\n]*=[ \t\r\n]*(["'])(1\.[01])\1(?:[ \t\r\n]+encoding[ \t\r\n]*=[ \t\r\n]*(["'])[A-Za-z][\w.-]*\3)?(?:[ \t\r\n]+standalone[ \t\r\n]*=[ \t\r\n]*(["'])(?:yes|no)\4)?[ \t\r\n]*\?>/y;
const DEEPEST = 120;
const TEXT_BUFFER = 8192;
const FIRST_LOAD = 64;

interface Open {
  raw: string;
  name: XmlName;
  namespaces: XmlNamespace[];
  scope: ReadonlyMap<string, string>;
}

interface Run {
  text: string;
  special: boolean;
  stop: '<' | '&';
}

const isSpace = (c: string | undefined) => c === ' ' || c === '\t' || c === '\n' || c === '\r';
const newlines = (s: string) => s.replace(/\r\n?/g, '\n');

export class XmlPull {
  namespaceAware = true;
  coalescing = false;
  readonly version: string | null = null;
  readonly start: number;

  private readonly xml: string;
  private pos = 0;
  private readonly open: Open[] = [];
  private rootDone = false;
  private dtdSeen = false;
  private closing: Open | null = null;
  private readonly entities = new Map<string, string>();

  constructor(xml: string) {
    this.xml = xml;
    if (INVALID_CHAR.test(xml)) throw new XmlUnrecorded('a character XML does not allow');
    if (xml.startsWith('<?xml') && isSpace(xml[5])) {
      DECLARATION.lastIndex = 0;
      const declared = DECLARATION.exec(xml);
      if (declared) {
        this.version = declared[2]!;
        this.pos = declared[0].length;
      }
    }
    this.start = this.pos;
  }

  position(at: number): XmlPosition {
    let line = 1;
    let start = 0;
    let afterCarriageReturn = false;
    for (let i = 0; i < at; i++) {
      const c = this.xml[i];
      if (c !== '\n' && c !== '\r') continue;
      if (c === '\r' && this.xml[i + 1] === '\n' && i + 1 < at) continue;
      line++;
      start = i + 1;
      afterCarriageReturn = c === '\r' && this.xml[i + 1] !== '\n';
    }
    return { line, column: at - start + (afterCarriageReturn ? 0 : 1), afterCarriageReturn };
  }

  next(): XmlEvent {
    if (this.closing) return this.close(this.closing);
    if (this.open.length > 0) return this.content();
    return this.outside();
  }

  private fail(message: string, at: number): never {
    throw new XmlSyntaxError(message, this.position(at));
  }

  private unfinished(): never {
    return this.fail('XML document structures must start and end within the same entity.', this.xml.length);
  }

  private looking(s: string): boolean {
    return this.xml.startsWith(s, this.pos);
  }

  private skipSpace(): boolean {
    const from = this.pos;
    while (isSpace(this.xml[this.pos])) this.pos++;
    return this.pos > from;
  }

  private name(): string | null {
    NAME.lastIndex = this.pos;
    const found = NAME.exec(this.xml);
    if (!found) return null;
    this.pos += found[0].length;
    return found[0];
  }

  private qualifiedName(): string | null {
    const first = this.name();
    if (first === null || this.xml[this.pos] !== ':') return first;
    this.pos++;
    const local = this.name();
    if (local === null) throw new XmlUnrecorded('a name ending in a colon');
    return `${first}:${local}`;
  }

  private outside(): XmlEvent {
    this.skipSpace();
    const at = this.pos;
    if (at >= this.xml.length) {
      if (!this.rootDone) this.fail('Premature end of file.', at);
      return { kind: 'END_DOCUMENT', at: null };
    }
    if (this.looking('<!--')) return this.comment();
    if (this.looking('<?')) return this.instruction();
    if (this.looking('<!DOCTYPE') && !this.rootDone) return this.doctype();
    if (this.xml[at] !== '<') this.fail(this.rootDone ? 'Content is not allowed in trailing section.' : 'Content is not allowed in prolog.', at);
    this.pos++;
    const next = this.xml[this.pos];
    if (next === undefined) {
      if (this.rootDone) throw new XmlUnrecorded('an unclosed tag after the root element');
      this.unfinished();
    }
    if (next === '!' || next === '?') throw new XmlUnrecorded('markup outside the root element');
    NAME.lastIndex = this.pos;
    if (!this.rootDone) return NAME.test(this.xml) ? this.element() : this.fail('The markup in the document preceding the root element must be well-formed.', this.pos);
    this.fail('The markup in the document following the root element must be well-formed.', next === '/' ? this.pos + 1 : this.pos);
  }

  private content(): XmlEvent {
    if (this.pos >= this.xml.length) this.unfinished();
    if (this.looking('<!--')) return this.comment();
    if (this.looking('<?')) return this.instruction();
    if (this.looking('</')) return this.endTag();
    if (this.xml[this.pos] === '<' && !this.looking('<![CDATA[')) {
      this.pos++;
      NAME.lastIndex = this.pos;
      if (!NAME.test(this.xml)) throw new XmlUnrecorded('a tag with no name');
      return this.element();
    }
    return this.coalescing ? this.merged() : this.characters();
  }

  private characters(): XmlEvent {
    if (this.looking('<![CDATA[')) return { kind: 'CHARACTERS', text: this.cdata(), at: this.pos };
    if (this.xml[this.pos] === '&') {
      const reference = this.reference();
      if (!reference.entity) return { kind: 'CHARACTERS', text: reference.text, at: this.pos };
      const rest = this.xml[this.pos] === '<' || this.xml[this.pos] === '&' ? null : this.run();
      if (rest?.special) throw new XmlUnrecorded('a declared entity before a ] or a line break');
      const stop = this.xml[this.pos];
      return { kind: 'CHARACTERS', text: reference.text + (rest?.text ?? ''), at: stop === '&' ? this.pos : this.pos + (this.looking('</') ? 2 : 1) };
    }
    const from = this.pos;
    const run = this.run();
    if (this.pos - from >= TEXT_BUFFER) throw new XmlUnrecorded('a text longer than the parser buffer, not coalesced');
    const refilled = this.refills(from);
    if (refilled && run.special) throw new XmlUnrecorded('a text across the parser buffer with a ] or a line break, not coalesced');
    const past = run.stop === '&' ? 1 : this.looking('</') ? 2 : 1;
    return { kind: 'CHARACTERS', text: run.text, at: run.special || refilled || this.outruns(from) ? this.pos : this.pos + past };
  }

  private refills(from: number): boolean {
    const boundary = FIRST_LOAD + TEXT_BUFFER * Math.max(1, Math.floor((from - FIRST_LOAD) / TEXT_BUFFER) + 1);
    return boundary < this.pos;
  }

  private outruns(from: number): boolean {
    return from < FIRST_LOAD && this.pos > FIRST_LOAD;
  }

  private merged(): XmlEvent {
    let text = '';
    for (;;) {
      if (this.looking('<![CDATA[')) text += this.cdata();
      else if (this.xml[this.pos] === '&') text += this.reference().text;
      else if (this.xml[this.pos] === '<') break;
      else text += this.run(false).text;
    }
    if (text === '') throw new XmlUnrecorded('an empty coalesced text');
    const past = this.looking('<!--') ? 4 : this.looking('</') || this.looking('<?') ? 2 : 1;
    return { kind: 'CHARACTERS', text, at: this.pos + past };
  }

  private run(split = true): Run {
    const from = this.pos;
    let first: string | null = null;
    let firstAt = 0;
    for (;;) {
      while (this.xml[this.pos] === '\n' || this.looking('\r\n') || (this.pos === from && this.xml[this.pos] === '\r')) this.pos++;
      while (this.pos < this.xml.length && !'<&]\r\n'.includes(this.xml[this.pos]!)) this.pos++;
      if (split && first !== null && firstAt < FIRST_LOAD && this.outruns(from)) return this.cutAtFirstLoad(from);
      const c = this.xml[this.pos];
      const delimiter = c === '\n' ? '\r' : c;
      if (c === undefined) {
        if (this.open.length === 1 && this.pos > from) throw new XmlUnrecorded('a text the document ends in');
        this.unfinished();
      }
      if (c === '<' || c === '&') return { text: newlines(this.xml.slice(from, this.pos)), special: first !== null, stop: c };
      if (split && first !== null && first !== delimiter) throw new XmlUnrecorded('a text with both a ] and a line break, not coalesced');
      const second = split && (first !== null || this.outruns(from));
      if (delimiter === '\r') {
        if (second) return { text: newlines(this.xml.slice(from, this.pos)), special: first !== null, stop: '<' };
        this.pos += this.xml[this.pos + 1] === '\n' ? 2 : 1;
      } else {
        const brackets = this.pos;
        while (this.xml[this.pos] === ']') this.pos++;
        if (this.pos - brackets > 1 && this.xml[this.pos] === '>') this.fail('The character sequence "]]>" must not appear in content unless used to mark the end of a CDATA section.', this.pos + 1);
        if (second) return { text: newlines(this.xml.slice(from, this.pos)), special: true, stop: '<' };
      }
      if (first === null) firstAt = this.pos - 1;
      first = delimiter!;
    }
  }

  private cutAtFirstLoad(from: number): Run {
    if (this.xml[FIRST_LOAD - 1] === '\r' && this.xml[FIRST_LOAD] === '\n') throw new XmlUnrecorded('a line break across the first load of the parser');
    this.pos = FIRST_LOAD;
    return { text: newlines(this.xml.slice(from, this.pos)), special: true, stop: '<' };
  }

  private cdata(): string {
    const end = this.xml.indexOf(']]>', this.pos + 9);
    if (end < 0) this.unfinished();
    const text = newlines(this.xml.slice(this.pos + 9, end));
    this.pos = end + 3;
    return text;
  }

  private reference(): { text: string; entity: boolean } {
    this.pos++;
    if (this.xml[this.pos] === '#') {
      const found = /#(x[0-9a-fA-F]+|[0-9]+);/y;
      found.lastIndex = this.pos;
      const digits = found.exec(this.xml);
      if (!digits) throw new XmlUnrecorded('a malformed character reference');
      this.pos = found.lastIndex;
      const code = digits[1]![0] === 'x' ? parseInt(digits[1]!.slice(1), 16) : Number(digits[1]);
      if (code > 0x10ffff || INVALID_CHAR.test(String.fromCodePoint(code))) this.fail(`Character reference "&#${digits[1]}" is an invalid XML character.`, this.pos);
      return { text: String.fromCodePoint(code), entity: false };
    }
    const name = this.name();
    if (name === null) this.fail("The entity name must immediately follow the '&' in the entity reference.", this.pos);
    if (this.xml[this.pos] !== ';') this.fail(`The reference to entity "${name}" must end with the ';' delimiter.`, this.pos);
    this.pos++;
    if (Object.hasOwn(PREDEFINED, name)) return { text: PREDEFINED[name]!, entity: false };
    const declared = this.entities.get(name);
    if (declared === undefined) this.fail(`The entity "${name}" was referenced, but not declared.`, this.pos);
    return { text: declared, entity: true };
  }

  private comment(): XmlEvent {
    const dashes = this.xml.indexOf('--', this.pos + 4);
    if (dashes < 0) this.unfinished();
    if (this.xml[dashes + 2] !== '>') this.fail('The string "--" is not permitted within comments.', dashes + 2);
    const text = newlines(this.xml.slice(this.pos + 4, dashes));
    this.pos = dashes + 3;
    return { kind: 'COMMENT', text, at: this.pos };
  }

  private instruction(): XmlEvent {
    const from = this.pos;
    this.pos += 2;
    const target = this.name();
    if (target === null) throw new XmlUnrecorded('a processing instruction with no target');
    if (target.toLowerCase() === 'xml') {
      if (from === 0 || !isSpace(this.xml[this.pos])) throw new XmlUnrecorded('a malformed XML declaration');
      this.fail('The processing instruction target matching "[xX][mM][lL]" is not allowed.', this.pos);
    }
    const spaced = this.skipSpace();
    const end = this.xml.indexOf('?>', this.pos);
    if (!spaced && end !== this.pos) {
      if (end < 0 && this.pos >= this.xml.length) this.unfinished();
      this.fail('White space is required between the processing instruction target and data.', this.pos);
    }
    if (end < 0) this.unfinished();
    const data = newlines(this.xml.slice(this.pos, end));
    this.pos = end + 2;
    return { kind: 'PROCESSING_INSTRUCTION', target, data, at: this.pos };
  }

  private doctype(): XmlEvent {
    const form = /<!DOCTYPE[ \t\r\n]+[\p{L}_][\p{L}\p{N}_.\-:]*(?:[ \t\r\n]+SYSTEM[ \t\r\n]+(?:"[^"]*"|'[^']*'))?[ \t\r\n]*(?:\[((?:[ \t\r\n]*<!ENTITY[ \t\r\n]+[\p{L}_][\p{L}\p{N}_.-]*[ \t\r\n]+(?:"[^"<&%]*"|'[^'<&%]*')[ \t\r\n]*>)*[ \t\r\n]*)\][ \t\r\n]*)?>/uy;
    form.lastIndex = this.pos;
    const found = form.exec(this.xml);
    if (!found || this.dtdSeen || found[0].includes('\r')) throw new XmlUnrecorded('a document type declaration of this shape');
    this.dtdSeen = true;
    this.pos = form.lastIndex;
    if (/[ \t\r\n]SYSTEM[ \t\r\n]/.test(found[0])) {
      if (found[1] !== undefined) throw new XmlUnrecorded('an external and an internal document type definition');
      this.fail('ParseError', this.pos);
    }
    for (const entity of (found[1] ?? '').matchAll(/<!ENTITY[ \t\r\n]+([^ \t\r\n]+)[ \t\r\n]+(["'])(.*?)\2/gs)) {
      if (!this.entities.has(entity[1]!)) this.entities.set(entity[1]!, entity[3]!);
    }
    return { kind: 'DTD', text: found[0], at: this.pos };
  }

  private element(): XmlEvent {
    if (this.open.length >= DEEPEST) throw new XmlUnrecorded(`elements nested more than ${DEEPEST} deep`);
    const raw = this.qualifiedName()!;
    const attributes: { raw: string; value: string }[] = [];
    let empty = false;
    for (;;) {
      const spaced = this.skipSpace();
      if (this.pos >= this.xml.length) this.unfinished();
      if (this.looking('/>') || this.looking('>')) {
        empty = this.xml[this.pos] === '/';
        this.pos += empty ? 2 : 1;
        break;
      }
      NAME.lastIndex = this.pos;
      if (!spaced || !NAME.test(this.xml)) this.fail(`Element type "${raw}" must be followed by either attribute specifications, ">" or "/>".`, this.pos);
      attributes.push(this.attribute(raw));
    }
    const element = this.namespaceAware ? this.resolve(raw, attributes) : this.unresolved(raw, attributes);
    this.open.push(element.open);
    if (empty) this.closing = element.open;
    return { kind: 'START_ELEMENT', name: element.open.name, attributes: element.attributes, namespaces: element.open.namespaces, scope: element.open.scope, at: this.pos };
  }

  private attribute(element: string): { raw: string; value: string } {
    const raw = this.qualifiedName()!;
    this.skipSpace();
    if (this.xml[this.pos] !== '=') {
      if (this.pos >= this.xml.length) this.unfinished();
      this.fail(`Attribute name "${raw}" associated with an element type "${element}" must be followed by the ' = ' character.`, this.pos);
    }
    this.pos++;
    this.skipSpace();
    const quote = this.xml[this.pos];
    if (quote !== '"' && quote !== "'") {
      if (quote === undefined) this.unfinished();
      this.fail(`Open quote is expected for attribute "${raw}" associated with an  element type  "${element}".`, this.pos);
    }
    this.pos++;
    let value = '';
    for (;;) {
      const c = this.xml[this.pos];
      if (c === undefined) this.unfinished();
      if (c === quote) break;
      if (c === '<') this.fail(`The value of attribute "${raw}" associated with an element type "${element}" must not contain the '<' character.`, this.pos);
      if (c === '&') value += this.reference().text;
      else if (this.looking('\r\n')) this.pos++;
      else {
        value += isSpace(c) ? ' ' : c;
        this.pos++;
      }
    }
    this.pos++;
    if (this.namespaceAware && raw.startsWith('xmlns:')) {
      if (value === '') this.fail(`${NAMES_SPEC}#EmptyPrefixedAttName?prefix="xmlns",localpart="${raw.slice(6)}",rawname="${raw}"`, this.pos);
      if (raw === 'xmlns:xml' || raw === 'xmlns:xmlns') throw new XmlUnrecorded('a declaration of a reserved prefix');
    }
    return { raw, value };
  }

  private split(raw: string): { prefix: string; local: string } {
    const colon = raw.indexOf(':');
    return colon < 0 ? { prefix: '', local: raw } : { prefix: raw.slice(0, colon), local: raw.slice(colon + 1) };
  }

  private resolve(raw: string, attributes: { raw: string; value: string }[]): { open: Open; attributes: XmlAttribute[] } {
    const namespaces: XmlNamespace[] = [];
    const scope = new Map(this.open.at(-1)?.scope ?? [['xml', XML_NAMESPACE], ['xmlns', XMLNS_NAMESPACE]]);
    const plain: { raw: string; value: string }[] = [];
    const seen = new Set<string>();
    for (const a of attributes) {
      if (seen.has(a.raw)) this.fail(`${NAMES_SPEC}#AttributeNotUnique?${raw}&${a.raw}`, this.pos);
      seen.add(a.raw);
      if (a.raw !== 'xmlns' && !a.raw.startsWith('xmlns:')) {
        plain.push(a);
        continue;
      }
      const prefix = a.raw === 'xmlns' ? null : a.raw.slice(6);
      namespaces.push({ prefix, uri: a.value || null });
      if (a.value) scope.set(prefix ?? '', a.value);
      else scope.delete('');
    }
    const name = this.split(raw);
    const ns = scope.get(name.prefix);
    if (name.prefix && ns === undefined) this.fail(`${NAMES_SPEC}#ElementPrefixUnbound?${name.prefix}&${raw}`, this.pos);
    const expanded = new Set<string>();
    const resolved = plain.map((a) => {
      const own = this.split(a.raw);
      const uri = own.prefix ? scope.get(own.prefix) : null;
      if (uri === undefined) this.fail(`${NAMES_SPEC}#AttributePrefixUnbound?${raw}&${a.raw}&${own.prefix}`, this.pos);
      const key = `${uri}|${own.local}`;
      if (expanded.has(key)) throw new XmlUnrecorded('two attributes of one name in one namespace');
      expanded.add(key);
      return { ...own, ns: uri, value: a.value };
    });
    return { open: { raw, name: { ...name, ns: ns ?? null }, namespaces, scope }, attributes: resolved };
  }

  private unresolved(raw: string, attributes: { raw: string; value: string }[]): { open: Open; attributes: XmlAttribute[] } {
    if (new Set(attributes.map((a) => a.raw)).size < attributes.length) throw new XmlUnrecorded('a repeated attribute with namespaces off');
    const scope = new Map([['xml', XML_NAMESPACE]]);
    const resolved = attributes.map((a) => {
      const own = this.split(a.raw);
      const ns = own.prefix === 'xml' ? XML_NAMESPACE : own.prefix === 'xmlns' ? XMLNS_NAMESPACE : null;
      return { ...own, ns, value: a.value };
    });
    return { open: { raw, name: { prefix: '', local: raw, ns: null }, namespaces: [], scope }, attributes: resolved };
  }

  private endTag(): XmlEvent {
    const open = this.open.at(-1)!;
    this.pos += 2;
    if (!this.looking(open.raw)) {
      if (open.raw.startsWith(this.xml.slice(this.pos))) throw new XmlUnrecorded('a document that ends inside an end tag');
      this.fail(`The element type "${open.raw}" must be terminated by the matching end-tag "</${open.raw}>".`, this.pos);
    }
    this.pos += open.raw.length;
    this.skipSpace();
    if (this.xml[this.pos] !== '>') throw new XmlUnrecorded('an end tag with more than a name');
    this.pos++;
    return this.close(open);
  }

  private close(open: Open): XmlEvent {
    this.closing = null;
    this.open.pop();
    if (this.open.length === 0) this.rootDone = true;
    return { kind: 'END_ELEMENT', name: open.name, namespaces: open.namespaces, scope: open.scope, at: this.pos };
  }
}
