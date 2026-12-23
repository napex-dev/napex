// XmlStreamWriter: builds an XML document by calls (case encoding/020). What the case does not show is a Gap.

import { ApexException, NotImplementedError, definePlugin, string, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';

interface Writer {
  out: string;
  /** Open elements, by the name written in their start tag. */
  open: string[];
  /** Whether the last start tag is still waiting for its `>`. */
  tagOpen: boolean;
}

const stateOf = (self: Value): Writer => (self as { v: ApexObject }).v.native as Writer;

/** A String argument; null is the NullPointerException naming the argument's position (encoding/020). */
function text(v: Value | undefined, position: number): string {
  if (v?.t !== 'String') throw new ApexException('System.NullPointerException', `Argument ${position} cannot be null`);
  return v.v;
}

const optional = (v: Value | undefined): string | null => (v?.t === 'String' ? v.v : null);
const qualified = (prefix: string | null, name: string) => (prefix ? `${prefix}:${name}` : name);
const escapeText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttribute = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Ends the pending start tag, before content or a child element. */
function settle(w: Writer): void {
  if (w.tagOpen) {
    w.out += '>';
    w.tagOpen = false;
  }
}

function attribute(ctx: NativeContext, w: Writer, rendered: string): void {
  if (!w.tagOpen) throw new NotImplementedError('XmlStreamWriter writing an attribute or namespace with no start tag open', ctx.loc);
  w.out += ` ${rendered}`;
}

export const xmlStreamWriterPlugin = definePlugin({
  name: 'stdlib/xml-stream-writer',
  register(r) {
    r.defineClass('XmlStreamWriter', {
      namespace: 'System',
      constructors: [{ params: [], impl: (_, self) => void (self.native = { out: '', open: [], tagOpen: false } satisfies Writer) }],
      instance: {
        writeStartDocument: {
          params: ['String', 'String'],
          returns: 'void',
          impl: (_, self, [encoding, version]) => {
            const encodingText = optional(encoding);
            stateOf(self).out += `<?xml version="${text(version, 2)}"${encodingText === null ? '' : ` encoding="${encodingText}"`}?>`;
          },
        },
        writeStartElement: {
          params: ['String', 'String', 'String'],
          returns: 'void',
          impl: (_, self, [prefix, name]) => {
            const w = stateOf(self);
            settle(w);
            const tag = qualified(optional(prefix), text(name, 2));
            w.out += `<${tag}`;
            w.open.push(tag);
            w.tagOpen = true;
          },
        },
        writeEmptyElement: {
          params: ['String', 'String', 'String'],
          returns: 'void',
          impl: (_, self, [prefix, name]) => {
            const w = stateOf(self);
            settle(w);
            w.out += `<${qualified(optional(prefix), text(name, 2))}/>`;
          },
        },
        writedefaultNamespace: { params: ['String'], returns: 'void', impl: (ctx, self, [ns]) => attribute(ctx, stateOf(self), `xmlns="${escapeAttribute(text(ns, 1))}"`) },
        writeNamespace: { params: ['String', 'String'], returns: 'void', impl: (ctx, self, [prefix, ns]) => attribute(ctx, stateOf(self), `xmlns:${text(prefix, 1)}="${escapeAttribute(text(ns, 2))}"`) },
        writeAttribute: {
          params: ['String', 'String', 'String', 'String'],
          returns: 'void',
          impl: (ctx, self, [prefix, , name, value]) => attribute(ctx, stateOf(self), `${qualified(optional(prefix), text(name, 3))}="${escapeAttribute(text(value, 4))}"`),
        },
        writeCharacters: {
          params: ['String'],
          returns: 'void',
          impl: (_, self, [s]) => {
            const w = stateOf(self);
            const content = escapeText(text(s, 1));
            settle(w);
            w.out += content;
          },
        },
        writeComment: {
          params: ['String'],
          returns: 'void',
          impl: (_, self, [s]) => {
            const w = stateOf(self);
            const content = text(s, 1);
            settle(w);
            w.out += `<!--${content}-->`;
          },
        },
        writeCData: {
          params: ['String'],
          returns: 'void',
          impl: (_, self, [s]) => {
            const w = stateOf(self);
            const content = text(s, 1);
            settle(w);
            w.out += `<![CDATA[${content}]]>`;
          },
        },
        writeEndElement: {
          params: [],
          returns: 'void',
          impl: (_, self) => {
            const w = stateOf(self);
            const tag = w.open.pop();
            if (tag === undefined) throw new ApexException('System.XmlException', 'No element was found to write: ');
            settle(w);
            w.out += `</${tag}>`;
          },
        },
        writeEndDocument: {
          params: [],
          returns: 'void',
          impl: (_, self) => {
            const w = stateOf(self);
            settle(w);
            for (let tag = w.open.pop(); tag !== undefined; tag = w.open.pop()) w.out += `</${tag}>`;
          },
        },
        getXmlString: {
          params: [],
          returns: 'String',
          impl: (ctx, self) => {
            const w = stateOf(self);
            if (w.tagOpen) throw new NotImplementedError('XmlStreamWriter.getXmlString with a start tag still open', ctx.loc);
            return string(w.out);
          },
        },
        close: { params: [], returns: 'void', impl: () => undefined },
      },
    });
  },
});
