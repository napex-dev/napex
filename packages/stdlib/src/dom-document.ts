// Dom.Document and Dom.XmlNode: reading an XML document and walking or building its tree (case encoding/021). What the case does not show is a Gap.

import { ApexException, NotImplementedError, definePlugin, integer, string, type NativeContext, type Value } from '@napex/plugin-api';

interface Attr {
  key: string;
  ns: string | null;
  value: string;
  /** `xmlns` and `xmlns:p` declarations are written but are no attributes of the node. */
  declaration: boolean;
}

interface Node {
  kind: 'element' | 'text' | 'comment';
  name: string;
  prefix: string | null;
  ns: string | null;
  text: string;
  attrs: Attr[];
  children: Node[];
  parent: Node | null;
  value?: Value;
}

interface Doc {
  root: Node | null;
}

const NODE_TYPE = 'Dom.XmlNodeType';
const NODE = 'Dom.XmlNode';

const element = (name: string, ns: string | null, prefix: string | null, parent: Node | null): Node => ({ kind: 'element', name, prefix, ns, text: '', attrs: [], children: [], parent });
const leaf = (kind: 'text' | 'comment', text: string, parent: Node): Node => ({ kind, name: '', prefix: null, ns: null, text, attrs: [], children: [], parent });

const decode = (s: string) => s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, (_, e: string) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ({ lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" } as Record<string, string>)[e]!));
const encodeText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const encodeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function xmlError(message: string): ApexException {
  return new ApexException('System.XmlException', message);
}

/** The namespace a name resolves to from the declarations in scope up the tree. */
function resolve(node: Node | null, prefix: string | null): string | null {
  for (let n = node; n; n = n.parent) {
    const d = n.attrs.find((a) => a.declaration && (prefix ? a.key === `xmlns:${prefix}` : a.key === 'xmlns'));
    if (d) return d.value;
  }
  return null;
}

/** Reads a document: elements with attributes and namespaces, text, comments and CDATA. Anything else (a DTD, a processing instruction beyond the XML declaration) is a Gap. */
function parse(ctx: NativeContext, xml: string): Node | null {
  let i = 0;
  let root: Node | null = null;
  let current: Node | null = null;
  const lineOf = (at: number) => xml.slice(0, at).split('\n').length;
  while (i < xml.length) {
    if (xml.startsWith('<?', i)) {
      const end = xml.indexOf('?>', i);
      if (end < 0 || !xml.startsWith('<?xml', i)) throw new NotImplementedError('Dom.Document.load of a processing instruction', ctx.loc);
      i = end + 2;
    } else if (xml.startsWith('<!--', i)) {
      const end = xml.indexOf('-->', i);
      if (end < 0) throw new NotImplementedError('Dom.Document.load of an unclosed comment', ctx.loc);
      if (current) current.children.push(leaf('comment', xml.slice(i + 4, end), current));
      i = end + 3;
    } else if (xml.startsWith('<![CDATA[', i)) {
      const end = xml.indexOf(']]>', i);
      if (end < 0 || !current) throw new NotImplementedError('Dom.Document.load of a CDATA section outside an element', ctx.loc);
      current.children.push(leaf('text', xml.slice(i + 9, end), current));
      i = end + 3;
    } else if (xml.startsWith('</', i)) {
      const end = xml.indexOf('>', i);
      const name = xml.slice(i + 2, end).trim();
      const open = current && (current.prefix ? `${current.prefix}:${current.name}` : current.name);
      if (!current || name !== open) {
        if (current && end > 0 && end + 1 <= 60) {
          throw xmlError(`Failed to parse XML due to: end tag name </${name}> must be the same as start tag <${open}> from line ${lineOf(i)} (position: START_TAG seen ${xml.slice(0, end + 1)}... @${lineOf(i)}:${end + 1 - (xml.lastIndexOf('\n', end) + 1)}) `);
        }
        throw new NotImplementedError('Dom.Document.load of malformed XML', ctx.loc);
      }
      current = current.parent;
      i = end + 1;
    } else if (xml[i] === '<') {
      const end = xml.indexOf('>', i);
      if (end < 0) throw new NotImplementedError('Dom.Document.load of an unclosed tag', ctx.loc);
      const selfClosing = xml[end - 1] === '/';
      const inner = xml.slice(i + 1, selfClosing ? end - 1 : end);
      const m = /^([^\s/>]+)([\s\S]*)$/.exec(inner);
      if (!m) throw new NotImplementedError('Dom.Document.load of an unnamed tag', ctx.loc);
      const [prefix, local] = m[1]!.includes(':') ? m[1]!.split(':') as [string, string] : [null, m[1]!];
      const node = element(local, null, prefix, current);
      for (const a of m[2]!.matchAll(/([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
        const key = a[1]!;
        node.attrs.push({ key, ns: null, value: decode(a[3] ?? a[4] ?? ''), declaration: key === 'xmlns' || key.startsWith('xmlns:') });
      }
      for (const a of node.attrs) if (!a.declaration && a.key.includes(':')) a.ns = resolve(node, a.key.split(':')[0]!);
      node.ns = resolve(node, prefix);
      if (current) current.children.push(node);
      else if (!root) root = node;
      if (!selfClosing) current = node;
      i = end + 1;
    } else {
      const end = xml.indexOf('<', i);
      const text = xml.slice(i, end < 0 ? xml.length : end);
      if (current) current.children.push(leaf('text', decode(text), current));
      else if (text.trim() !== '') throw new NotImplementedError('Dom.Document.load of text outside the root element', ctx.loc);
      i = end < 0 ? xml.length : end;
    }
  }
  if (current) throw new NotImplementedError('Dom.Document.load of a document with an element left open', ctx.loc);
  return root;
}

function write(n: Node): string {
  if (n.kind === 'text') return encodeText(n.text);
  if (n.kind === 'comment') return `<!--${n.text}-->`;
  const tag = n.prefix ? `${n.prefix}:${n.name}` : n.name;
  const attrs = n.attrs.map((a) => ` ${a.key}="${encodeAttr(a.value)}"`).join('');
  // An element with no children is written `<x />`, with a space (case encoding/021).
  return n.children.length ? `<${tag}${attrs}>${n.children.map(write).join('')}</${tag}>` : `<${tag}${attrs} />`;
}

const docOf = (self: Value): Doc => (self as { v: { native: Doc } }).v.native;
const nodeOf = (self: Value): Node => (self as { v: { native: Node } }).v.native;

/** The node's object, the same one each time it is asked for. */
function valueOf(ctx: NativeContext, n: Node): Value {
  return (n.value ??= ctx.newObject({ name: NODE, args: [] }, n));
}

const list = (ctx: NativeContext, nodes: Node[]): Value => {
  const out = ctx.construct({ name: 'List', args: [{ name: NODE, args: [] }] }, []);
  for (const n of nodes) ctx.call(out, 'add', [valueOf(ctx, n)]);
  return out;
};

const text = (v: Value | undefined): string | null => (v?.t === 'String' ? v.v : null);
const named = (n: Node, name: string | null, ns: string | null) => n.kind === 'element' && n.name === name && (ns === null || n.ns === ns);

export const domDocumentPlugin = definePlugin({
  name: 'stdlib/dom-document',
  register(r) {
    r.defineClass('XmlNodeType', { namespace: 'Dom', enumValues: ['COMMENT', 'ELEMENT', 'TEXT'] });

    // A bare `Document` is the object (case types/202), so the class has no other name; the org spells its namespace in lower case (case types/200).
    r.defineClass('dom.Document', {
      constructors: [{ params: [], impl: (_, self) => void (self.native = { root: null } satisfies Doc) }],
      instance: {
        load: {
          params: ['String'],
          returns: 'void',
          impl: (ctx, self, [xml]) => {
            if (xml?.t !== 'String') throw new NotImplementedError('Dom.Document.load of null', ctx.loc);
            docOf(self).root = parse(ctx, xml.v);
          },
        },
        getRootElement: { params: [], returns: NODE, impl: (ctx, self) => (docOf(self).root ? valueOf(ctx, docOf(self).root!) : null) },
        createRootElement: {
          params: ['String', 'String', 'String'],
          returns: NODE,
          impl: (ctx, self, [name, ns, prefix]) => {
            if (docOf(self).root) throw new NotImplementedError('Dom.Document.createRootElement on a document with a root', ctx.loc);
            const root = element(text(name) ?? '', text(ns), text(prefix), null);
            docOf(self).root = root;
            return valueOf(ctx, root);
          },
        },
        toXmlString: { params: [], returns: 'String', impl: (_, self) => string(`<?xml version="1.0" encoding="UTF-8"?>${docOf(self).root ? write(docOf(self).root!) : ''}`) },
      },
    });

    r.defineClass('XmlNode', {
      namespace: 'Dom',
      instance: {
        getName: { params: [], returns: 'String', impl: (_, self) => (nodeOf(self).kind === 'element' ? string(nodeOf(self).name) : null) },
        getNamespace: { params: [], returns: 'String', impl: (_, self) => (nodeOf(self).ns === null ? null : string(nodeOf(self).ns!)) },
        getNodeType: { params: [], returns: NODE_TYPE, impl: (ctx, self) => ctx.enumValue(NODE_TYPE, nodeOf(self).kind.toUpperCase()) },
        // The text of an element is its own text nodes run together, children's text not included.
        getText: { params: [], returns: 'String', impl: (_, self) => string(nodeOf(self).kind === 'element' ? nodeOf(self).children.filter((c) => c.kind === 'text').map((c) => c.text).join('') : nodeOf(self).text) },
        getChildren: { params: [], returns: `List<${NODE}>`, impl: (ctx, self) => list(ctx, nodeOf(self).children) },
        getChildElements: { params: [], returns: `List<${NODE}>`, impl: (ctx, self) => list(ctx, nodeOf(self).children.filter((c) => c.kind === 'element')) },
        getChildElement: {
          params: ['String', 'String'],
          returns: NODE,
          impl: (ctx, self, [name, ns]) => {
            const found = nodeOf(self).children.find((c) => named(c, text(name), text(ns)));
            return found ? valueOf(ctx, found) : null;
          },
        },
        getParent: { params: [], returns: NODE, impl: (ctx, self) => (nodeOf(self).parent ? valueOf(ctx, nodeOf(self).parent!) : null) },
        getAttributeCount: { params: [], returns: 'Integer', impl: (_, self) => integer(nodeOf(self).attrs.filter((a) => !a.declaration).length) },
        getAttributeKeyAt: {
          params: ['Integer'],
          returns: 'String',
          impl: (ctx, self, [i]) => {
            const a = nodeOf(self).attrs.filter((x) => !x.declaration)[i?.t === 'Integer' ? i.v : -1];
            if (!a) throw new NotImplementedError('Dom.XmlNode.getAttributeKeyAt out of range', ctx.loc);
            return string(a.key);
          },
        },
        getAttributeValue: {
          params: ['String', 'String'],
          returns: 'String',
          impl: (_, self, [key, ns]) => {
            const a = nodeOf(self).attrs.find((x) => !x.declaration && x.key === text(key) && (text(ns) === null || x.ns === text(ns)));
            return a ? string(a.value) : null;
          },
        },
        getAttribute: {
          params: ['String', 'String'],
          returns: 'String',
          impl: (_, self, [key, ns]) => {
            const a = nodeOf(self).attrs.find((x) => !x.declaration && x.key === text(key) && (text(ns) === null || x.ns === text(ns)));
            return a ? string(a.value) : null;
          },
        },
        addChildElement: {
          params: ['String', 'String', 'String'],
          returns: NODE,
          impl: (ctx, self, [name, ns, prefix]) => {
            const child = element(text(name) ?? '', text(ns), text(prefix), nodeOf(self));
            nodeOf(self).children.push(child);
            return valueOf(ctx, child);
          },
        },
        addTextNode: {
          params: ['String'],
          returns: NODE,
          impl: (ctx, self, [t]) => {
            const child = leaf('text', text(t) ?? '', nodeOf(self));
            nodeOf(self).children.push(child);
            return valueOf(ctx, child);
          },
        },
        setAttribute: { params: ['String', 'String'], returns: 'void', impl: (_, self, [key, value]) => void nodeOf(self).attrs.push({ key: text(key) ?? '', ns: null, value: text(value) ?? '', declaration: false }) },
      },
    });
  },
});
