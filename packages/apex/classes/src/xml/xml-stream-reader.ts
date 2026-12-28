// XmlStreamReader over the pull parser: what each call answers at each event (cases encoding/029 to 035). What the cases do not show is a Gap.

import { ApexException, NotImplementedError, boolean, defineNativeClasses, integer, string, stringIn, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import { XML_NAMESPACE, XMLNS_NAMESPACE, XmlPull, XmlSyntaxError, XmlUnrecorded, type XmlEvent, type XmlEventKind, type XmlPosition } from './xml-pull.ts';

interface Reader {
  xml: string;
  parser: XmlPull;
  event: XmlEvent;
  failed: boolean;
}

const TAG = 'System.XmlTag';
const TAGS = ['START_ELEMENT', 'END_ELEMENT', 'PROCESSING_INSTRUCTION', 'CHARACTERS', 'COMMENT', 'SPACE', 'START_DOCUMENT', 'END_DOCUMENT', 'ENTITY_REFERENCE', 'ATTRIBUTE', 'DTD', 'CDATA', 'NAMESPACE', 'NOTATION_DECLARATION', 'ENTITY_DECLARATION'];
const CODES: Record<Exclude<XmlEventKind, 'START_DOCUMENT'>, number> = { START_ELEMENT: 1, END_ELEMENT: 2, PROCESSING_INSTRUCTION: 3, CHARACTERS: 4, COMMENT: 5, END_DOCUMENT: 8, DTD: 11 };
const TEXT_STATES = 'CHARACTERS, COMMENT, CDATA, SPACE, ENTITY_REFERENCE, DTD';
const ELEMENT_STATES = 'START_ELEMENT, END_ELEMENT, UNKNOWN_EVENT_TYPE, 13';

const stateOf = (self: Value): Reader => (self as { v: ApexObject }).v.native as Reader;
const xmlError = (message: string) => new ApexException('System.XmlException', message);
const orNull = (v: string | null | undefined): Value => (v === null || v === undefined ? null : string(v));

const at = (p: XmlPosition | null) => (p ? [p.line, p.column] : [-1, -1]);
const parseError = (position: XmlPosition | null, message: string) => xmlError(`ParseError at [row,col]:[${at(position).join(',')}]\nMessage: ${message}`);

function required(v: Value | undefined, position: number): string {
  const text = stringIn(v);
  if (text === null) throw new ApexException('System.NullPointerException', `Argument ${position} cannot be null`);
  return text;
}

function given(v: Value | undefined): number | boolean {
  if (v?.t !== 'Integer' && v?.t !== 'Boolean') throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
  return v.v;
}

function parsing<T>(ctx: NativeContext, run: () => T): T {
  try {
    return run();
  } catch (e) {
    if (e instanceof XmlSyntaxError) throw parseError(e.position, e.message);
    if (e instanceof XmlUnrecorded) throw new NotImplementedError(`XmlStreamReader reading ${e.message}`, ctx.loc);
    throw e;
  }
}

function reader(ctx: NativeContext, self: Value): Reader {
  const r = stateOf(self);
  if (r.failed) throw new NotImplementedError('XmlStreamReader after a parse error', ctx.loc);
  return r;
}

function location(ctx: NativeContext, r: Reader): XmlPosition | null {
  if (r.event.at === null) return null;
  const position = r.parser.position(r.event.at);
  if (position.afterCarriageReturn && r.event.kind !== 'CHARACTERS' && r.event.kind !== 'END_ELEMENT') throw new NotImplementedError('XmlStreamReader.getLocation after a lone carriage return', ctx.loc);
  return position;
}

function advance(ctx: NativeContext, r: Reader): Value {
  if (r.event.kind === 'END_DOCUMENT') return null;
  try {
    r.event = parsing(ctx, () => r.parser.next());
  } catch (e) {
    r.failed = true;
    throw e;
  }
  return integer(CODES[r.event.kind as keyof typeof CODES]);
}

const isWhiteSpace = (e: XmlEvent) => e.kind === 'CHARACTERS' && /^[ \t\r\n]*$/.test(e.text!);
const isElement = (e: XmlEvent) => e.kind === 'START_ELEMENT' || e.kind === 'END_ELEMENT';

function beforeDtd(ctx: NativeContext, r: Reader, method: string): XmlEvent {
  if (r.event.kind === 'DTD') throw new NotImplementedError(`XmlStreamReader.${method} at a document type declaration`, ctx.loc);
  return r.event;
}

function instruction(ctx: NativeContext, r: Reader, method: string): XmlEvent {
  const e = beforeDtd(ctx, r, method);
  if (e.kind !== 'PROCESSING_INSTRUCTION') throw xmlError(`Illegal State: Current state of the parser is ${e.kind} But Expected state is 3`);
  return e;
}

function startElement(r: Reader, message: string): XmlEvent {
  if (r.event.kind !== 'START_ELEMENT') throw xmlError(`Illegal State: ${message}`);
  return r.event;
}

const attributeState = (method: string) => `Current state is not among the states START_ELEMENT , ATTRIBUTEvalid for ${method}()`;

function namespaces(r: Reader, state: (kind: string) => string): XmlEvent {
  if (!isElement(r.event)) throw xmlError(`Illegal State: ${state(r.event.kind)}`);
  return r.event;
}

function namespaceAt(ctx: NativeContext, e: XmlEvent, index: number): { prefix: string | null; uri: string | null } | undefined {
  const declared = e.namespaces!;
  if (index >= 0 && index < declared.length) return declared[index];
  if (declared.length > 0 || index < -1) throw new NotImplementedError('XmlStreamReader namespace index out of range', ctx.loc);
  return index === -1 ? { prefix: 'xmlns', uri: XMLNS_NAMESPACE } : undefined;
}

function shown(xml: string): string {
  return xml.length > 50 ? `${xml.slice(0, 47)}...` : xml;
}

type Attribute = NonNullable<XmlEvent['attributes']>[number];

function attributeAt(wrongState: string, read: (a: Attribute) => string | null) {
  return {
    params: ['Integer'],
    returns: 'String',
    impl: (ctx: NativeContext, self: Value, [i]: Value[]) => {
      const index = given(i) as number;
      const a = startElement(reader(ctx, self), wrongState).attributes![index];
      return a ? orNull(read(a)) : null;
    },
  };
}

function is(test: (e: XmlEvent) => boolean) {
  return { params: [], returns: 'Boolean', impl: (ctx: NativeContext, self: Value) => boolean(test(reader(ctx, self).event)) };
}

export const xmlStreamReaderClasses = defineNativeClasses({
  name: 'apex-classes/xml-stream-reader',
  register(r) {
    r.defineClass('XmlTag', { namespace: 'System', enumValues: TAGS });
    r.defineClass('XmlStreamReader', {
      namespace: 'System',
      constructors: [
        {
          params: ['String'],
          impl: (ctx, self, [input]) => {
            const xml = required(input, 1);
            const parser = parsing(ctx, () => new XmlPull(xml));
            self.native = { xml, parser, event: { kind: 'START_DOCUMENT', at: parser.start }, failed: false } satisfies Reader;
          },
        },
      ],
      instance: {
        next: { params: [], returns: 'Integer', impl: (ctx, self) => advance(ctx, reader(ctx, self)) },
        nextTag: {
          params: [],
          returns: 'Integer',
          impl: (ctx, self) => {
            const state = reader(ctx, self);
            if (state.event.kind === 'END_DOCUMENT') throw xmlError('No Such Element: END_DOCUMENT reached: no more elements on the stream.');
            for (;;) {
              const code = advance(ctx, state);
              const e = state.event;
              if (isElement(e)) return code;
              if (e.kind === 'COMMENT' || e.kind === 'PROCESSING_INSTRUCTION' || isWhiteSpace(e)) continue;
              throw parseError(location(ctx, state), `found: ${e.kind}, expected START_ELEMENT or END_ELEMENT`);
            }
          },
        },
        hasNext: { params: [], returns: 'Boolean', impl: (_, self) => boolean(stateOf(self).event.kind !== 'END_DOCUMENT') },
        getEventType: { params: [], returns: TAG, impl: (ctx, self) => ctx.enumValue(TAG, stateOf(self).event.kind) },
        setCoalescing: {
          params: ['Boolean'],
          returns: 'void',
          impl: (ctx, self, [value]) => {
            const on = given(value) as boolean;
            const state = reader(ctx, self);
            if (state.event.kind === 'START_DOCUMENT') state.parser.coalescing = on;
          },
        },
        setNamespaceAware: {
          params: ['Boolean'],
          returns: 'void',
          impl: (ctx, self, [value]) => {
            const on = given(value) as boolean;
            const state = reader(ctx, self);
            if (state.event.kind === 'START_DOCUMENT') state.parser.namespaceAware = on;
          },
        },
        getVersion: {
          params: [],
          returns: 'String',
          impl: (ctx, self) => {
            const state = reader(ctx, self);
            return state.event.kind === 'END_DOCUMENT' ? null : orNull(state.parser.version);
          },
        },
        getLocation: {
          params: [],
          returns: 'String',
          impl: (ctx, self) => {
            const [line, column] = at(location(ctx, reader(ctx, self)));
            return string(`Line: ${line} Column: ${column}`);
          },
        },
        toString: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(`System.XmlStreamReader[Size=${stateOf(self).xml.length}, XML='${shown(stateOf(self).xml)}']`) },
        getLocalName: { params: [], returns: 'String', impl: (ctx, self) => orNull(beforeDtd(ctx, reader(ctx, self), 'getLocalName').name?.local) },
        getPrefix: { params: [], returns: 'String', impl: (ctx, self) => orNull(beforeDtd(ctx, reader(ctx, self), 'getPrefix').name?.prefix) },
        getNamespace: { params: [], returns: 'String', impl: (ctx, self) => orNull(beforeDtd(ctx, reader(ctx, self), 'getNamespace').name?.ns) },
        getText: {
          params: [],
          returns: 'String',
          impl: (ctx, self) => {
            const e = reader(ctx, self).event;
            if (e.text === undefined) throw xmlError(`Illegal State: Current state ${e.kind} is not among the states${TEXT_STATES} valid for getText() `);
            return string(e.text);
          },
        },
        hasName: is(isElement),
        hasText: is((e) => e.text !== undefined),
        isStartElement: is((e) => e.kind === 'START_ELEMENT'),
        isEndElement: is((e) => e.kind === 'END_ELEMENT'),
        isCharacters: is((e) => e.kind === 'CHARACTERS'),
        isWhiteSpace: is(isWhiteSpace),
        getPITarget: { params: [], returns: 'String', impl: (ctx, self) => string(instruction(ctx, reader(ctx, self), 'getPITarget').target!) },
        getPIData: { params: [], returns: 'String', impl: (ctx, self) => string(instruction(ctx, reader(ctx, self), 'getPIData').data!) },
        getAttributeCount: { params: [], returns: 'Integer', impl: (ctx, self) => integer(startElement(reader(ctx, self), attributeState('getAttributeCount')).attributes!.length) },
        getAttributeLocalName: attributeAt('null', (a) => a.local),
        getAttributeNamespace: attributeAt(attributeState('getAttributeNamespace'), (a) => a.ns),
        getAttributePrefix: attributeAt(attributeState('getAttributePrefix'), (a) => a.prefix),
        getAttributeType: attributeAt(attributeState('getAttributeType'), () => 'CDATA'),
        getAttributeValueAt: attributeAt(attributeState('getAttributeValue'), (a) => a.value),
        getAttributeValue: {
          params: ['String', 'String'],
          returns: 'String',
          impl: (ctx, self, [uri, local]) => {
            const name = required(local, 2);
            const ns = stringIn(uri);
            const e = startElement(reader(ctx, self), attributeState('getAttributeValue'));
            return orNull(e.attributes!.find((a) => a.local === name && (ns === null || (a.ns ?? '') === ns))?.value);
          },
        },
        getNamespaceCount: {
          params: [],
          returns: 'Integer',
          impl: (ctx, self) => integer(namespaces(reader(ctx, self), (kind) => `Current event state is ${kind} is not among the states ${ELEMENT_STATES} valid for getNamespaceCount().`).namespaces!.length),
        },
        getNamespacePrefix: {
          params: ['Integer'],
          returns: 'String',
          impl: (ctx, self, [i]) => {
            const index = given(i) as number;
            const e = namespaces(reader(ctx, self), (kind) => `Current state ${kind} is not among the states ${ELEMENT_STATES} valid for getNamespacePrefix().`);
            const found = namespaceAt(ctx, e, index);
            if (!found) throw new ApexException('System.NullPointerException', 'Cannot invoke "String.equals(Object)" because "prefix" is null');
            return orNull(found.prefix);
          },
        },
        getNamespaceURIAt: {
          params: ['Integer'],
          returns: 'String',
          impl: (ctx, self, [i]) => {
            const index = given(i) as number;
            const e = namespaces(reader(ctx, self), (kind) => `Current state ${kind} is not among the states ${ELEMENT_STATES} valid for getNamespaceURI().`);
            return orNull(namespaceAt(ctx, e, index)?.uri);
          },
        },
        getNamespaceURI: {
          params: ['String'],
          returns: 'String',
          impl: (ctx, self, [p]) => {
            const prefix = required(p, 1);
            const state = reader(ctx, self);
            const e = state.event;
            if (isElement(e)) {
              if (prefix === 'xmlns' && !e.scope!.has('xmlns')) throw new NotImplementedError('XmlStreamReader.getNamespaceURI of xmlns with namespaces off', ctx.loc);
              return orNull(e.scope!.get(prefix));
            }
            if (e.kind !== 'END_DOCUMENT') throw new NotImplementedError('XmlStreamReader.getNamespaceURI away from an element', ctx.loc);
            if (prefix === 'xmlns' && !state.parser.namespaceAware) throw new NotImplementedError('XmlStreamReader.getNamespaceURI of xmlns with namespaces off', ctx.loc);
            return orNull(prefix === 'xml' ? XML_NAMESPACE : prefix === 'xmlns' ? XMLNS_NAMESPACE : null);
          },
        },
      },
    });
  },
});
