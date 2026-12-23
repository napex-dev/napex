// Reads the markup of Blob.toPdf as the org does: nothing is refused, what is no tag is text (cases encoding/023, 025, 028).

export type MarkupToken =
  | { kind: 'text'; text: string }
  | { kind: 'open'; name: string; attributes: Map<string, string>; selfClosing: boolean }
  | { kind: 'close'; name: string };

/** The names HTML 4 gives U+00A0 to U+00FF, in order. */
const LATIN1 = (
  'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest ' +
  'Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig ' +
  'agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml'
).split(' ');

/** The other names of HTML 4: characters that Times lacks, so which ones does not show. */
const BEYOND_TIMES = (
  'Alpha Beta Gamma Delta Epsilon Zeta Eta Theta Iota Kappa Lambda Mu Nu Xi Omicron Pi Rho Sigma Tau Upsilon Phi Chi Psi Omega ' +
  'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigmaf sigma tau upsilon phi chi psi omega thetasym upsih piv ' +
  'ensp emsp thinsp zwnj zwj lrm rlm prime Prime oline frasl weierp image real alefsym larr uarr rarr darr harr crarr lArr uArr rArr dArr hArr ' +
  'forall part exist empty nabla isin notin ni prod sum minus lowast radic prop infin ang and or cap cup int there4 sim cong asymp ne equiv le ge ' +
  'sub sup nsub sube supe oplus otimes perp sdot lceil rceil lfloor rfloor lang rang loz spades clubs hearts diams'
).split(' ');

const ENTITIES = new Map<string, string>([
  ...BEYOND_TIMES.map((name): [string, string] => [name, '\ufffd']),
  ...LATIN1.map((name, i): [string, string] => [name, String.fromCharCode(0xa0 + i)]),
  ...Object.entries({
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
    OElig: 'Œ', oelig: 'œ', Scaron: 'Š', scaron: 'š', Yuml: 'Ÿ', fnof: 'ƒ', circ: 'ˆ', tilde: '˜',
    ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', sbquo: '‚', ldquo: '“', rdquo: '”', bdquo: '„',
    dagger: '†', Dagger: '‡', bull: '•', hellip: '…', permil: '‰', lsaquo: '‹', rsaquo: '›', euro: '€', trade: '™',
  }),
]);

/** The character of a number, or U+FFFD where there is none. */
const character = (code: number) => (code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '\ufffd');

/** An unknown name stays as it is written, and a known one needs no semicolon (cases encoding/023, 028). */
const decoded = (text: string) =>
  text.replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|(\w+));?/g, (all, decimal?: string, hex?: string, name?: string) =>
    decimal ? character(Number(decimal)) : hex ? character(parseInt(hex, 16)) : (ENTITIES.get(name!) ?? all));

/** Elements whose content is no text of the page. */
const HIDDEN = new Set(['script', 'style', 'title']);

/** A quote holds a `>` only where it starts a value (case encoding/028). */
const TAG = /<(\/?)([a-zA-Z][^\s/>]*)((?:=\s*"[^"]*"|=\s*'[^']*'|=(?!\s*["'])|[^=>])*)>/y;
const ATTRIBUTE = /([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>][^\s>]*)))?/g;

export function readMarkup(html: string): MarkupToken[] {
  const tokens: MarkupToken[] = [];
  let at = 0;
  const skipPast = (end: string) => {
    const found = html.indexOf(end, at);
    at = found < 0 ? html.length : found + end.length;
  };
  while (at < html.length) {
    if (html[at] !== '<' || !/^<[a-zA-Z/!?]/.test(html.slice(at, at + 2))) {
      const next = html.indexOf('<', at + 1);
      const end = next < 0 ? html.length : next;
      tokens.push({ kind: 'text', text: decoded(html.slice(at, end)) });
      at = end;
    } else if (html.startsWith('<!--', at)) skipPast('-->');
    else if (html.startsWith('<![CDATA[', at)) {
      const start = at + 9;
      skipPast(']]>');
      tokens.push({ kind: 'text', text: html.slice(start, html.startsWith(']]>', at - 3) ? at - 3 : at) });
    } else if (html[at + 1] === '!' || html[at + 1] === '?') skipPast('>');
    else {
      TAG.lastIndex = at;
      const tag = TAG.exec(html);
      // A tag that never ends takes the rest of the markup with it (case encoding/025).
      if (!tag) {
        skipPast('>');
        continue;
      }
      at = TAG.lastIndex;
      const name = tag[2]!.toLowerCase();
      if (tag[1]) {
        tokens.push({ kind: 'close', name });
        continue;
      }
      const attributes = new Map<string, string>();
      for (const [, key, double, single, bare] of tag[3]!.matchAll(ATTRIBUTE)) attributes.set(key!.toLowerCase(), decoded(double ?? single ?? bare ?? ''));
      const selfClosing = tag[3]!.endsWith('/');
      tokens.push({ kind: 'open', name, attributes, selfClosing });
      if (!selfClosing && HIDDEN.has(name)) {
        const close = html.slice(at).search(new RegExp(`</${name}\\b`, 'i'));
        at = close < 0 ? html.length : at + close;
      }
    }
  }
  return tokens;
}
