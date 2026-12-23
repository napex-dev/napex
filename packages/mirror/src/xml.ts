// A small reader for Metadata API source files: elements, attributes, text and
// entities. No DTDs, no processing beyond the XML declaration, no mixed content.

export interface XmlNode {
  name: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENTITIES[e] ?? m;
  });
}

/** Parses a document and returns its root element. Throws on malformed input. */
export function parseXml(src: string, file = 'xml'): XmlNode {
  const stack: XmlNode[] = [{ name: '#document', attrs: {}, children: [], text: '' }];
  const tag = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
  let last = 0;
  for (let m = tag.exec(src); m; m = tag.exec(src)) {
    const top = stack[stack.length - 1]!;
    top.text += decode(src.slice(last, m.index));
    last = tag.lastIndex;
    const [whole, cdata, close, name, attrSrc, selfClose] = m;
    if (cdata !== undefined) top.text += cdata;
    if (!name || whole.startsWith('<!--') || whole.startsWith('<?')) continue;
    if (close) {
      if (top.name !== name) throw new Error(`${file}: </${name}> closes <${top.name}>`);
      top.text = top.children.length ? '' : top.text;
      stack.pop();
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const a of attrSrc!.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attrs[a[1]!] = decode(a[2] ?? a[3] ?? '');
    const node: XmlNode = { name, attrs, children: [], text: '' };
    top.children.push(node);
    if (!selfClose) stack.push(node);
  }
  if (stack.length !== 1) throw new Error(`${file}: <${stack[stack.length - 1]!.name}> is not closed`);
  const root = stack[0]!.children[0];
  if (!root) throw new Error(`${file}: no root element`);
  return root;
}

/** The text of the first child element with this name, or undefined. */
export function childText(node: XmlNode, name: string): string | undefined {
  return node.children.find((c) => c.name === name)?.text;
}

/** Whether the child element's text is `true`. */
export const childFlag = (node: XmlNode, name: string): boolean => childText(node, name) === 'true';

/** The child element's text as a number, or undefined when there is none. */
export function childNumber(node: XmlNode, name: string): number | undefined {
  const t = childText(node, name);
  return t === undefined ? undefined : Number(t);
}

/** Whether the node has a child element with this name. */
export function hasChild(node: XmlNode, name: string): boolean {
  return node.children.some((c) => c.name === name);
}

export function childrenNamed(node: XmlNode, name: string): XmlNode[] {
  return node.children.filter((c) => c.name === name);
}
