// Writes the file of a Blob.toPdf object by object as the org's library does, so that its size and structure are the org's (cases encoding/022 to 028).

import { randomBytes } from 'node:crypto';
import pako from 'pako';
import { DOT, type PdfLayout, type PdfLine } from './pdf-layout.ts';

/** What the org's files name as their maker. */
const ORG_PRODUCER = 'iText 2.0.8 \\(by lowagie.com\\)';
/** The maker of a file that has the text of the markup but not the org's layout. */
const OWN_PRODUCER = 'Napex: the text only, not the layout of the org';

const latin1 = (text: string) => Buffer.from(text, 'latin1');

/** A height on the page, to two decimals. The org counts in single precision, and a half goes to the even neighbour (case encoding/024). */
function coordinate(dots: number): string {
  const y = Math.fround(792 - Math.fround(dots * Math.fround(DOT)));
  const hundredths = Math.round(y * 100);
  return String((hundredths - y * 100 === 0.5 && hundredths % 2 ? hundredths - 1 : hundredths) / 100);
}

const escaped = (bytes: readonly number[]) => Buffer.from(bytes).toString('latin1').replace(/[()\\]/g, '\\$&');

const textOf = (line: PdfLine) => `BT\n/F1 12 Tf\n1 0 0 1 42 ${coordinate(line.baseline)} Tm\n(${escaped(line.bytes)})Tj\nET\n`;

const contentOf = (lines: readonly PdfLine[]) =>
  'q\nBT\n0 792 Td\nET\nQ\nq\n0.0375 w\n2 J\n0 j\n10 M\n[]0 d\n36 756 m\n576 756 l\n576 36.04 l\n36 36.04 l\n36 756 l\nh\nW\nn\n' +
  `${lines.length ? '0 0 0 rg\n' : ''}${lines.map(textOf).join('')}Q\nq\nQ\n`;

/** `D:20261223225401Z`, in UTC. */
const pdfDate = (ms: number) => `D:${new Date(ms).toISOString().replace(/\D/g, '').slice(0, 14)}Z`;

export function writePdf({ pages, asInTheOrg }: PdfLayout, now: number): Uint8Array {
  const parts: Buffer[] = [];
  const offsets: number[] = [];
  let length = 0;
  const write = (part: Buffer) => {
    parts.push(part);
    length += part.length;
  };
  /** Objects are numbered in the order the library first needs them, which is not the order it writes them in. */
  let last = 0;
  const number = () => ++last;
  const object = (n: number, body: string) => {
    offsets[n] = length;
    write(latin1(`${n} 0 obj${body}\nendobj\n`));
  };

  write(latin1('%PDF-1.4\n%âãÏÓ\n'));
  let font: number | undefined;
  let tree: number | undefined;
  const kids: number[] = [];
  const firstPage = number();
  for (const lines of pages) {
    if (lines.length) font ??= number();
    const content = number();
    // Not node:zlib: its bytes, and so the size of the file, depend on how Node was built. pako 1 gives the org's on every machine.
    const deflated = Buffer.from(pako.deflate(latin1(contentOf(lines))));
    offsets[content] = length;
    write(latin1(`${content} 0 obj <</Filter/FlateDecode/Length ${deflated.length}>>stream\n`));
    write(deflated);
    write(latin1('\nendstream\nendobj\n'));
    const page = kids.length ? number() : firstPage;
    tree ??= number();
    const fonts = lines.length ? `/Font<</F1 ${font} 0 R>>` : '';
    object(page, `<</Contents ${content} 0 R/Type/Page/Resources<</ProcSet [/PDF /Text /ImageB /ImageC /ImageI]${fonts}>>/Parent ${tree} 0 R/MediaBox[0 0 612 792]>>`);
    kids.push(page);
  }
  if (font) object(font, '<</Subtype/Type1/Type/Font/BaseFont/Times-Roman/Encoding/WinAnsiEncoding>>');
  object(tree!, `<</Kids[${kids.map((k) => `${k} 0 R`).join(' ')}]/Type/Pages/Count ${kids.length}>>`);
  const catalog = number();
  object(catalog, `<</Type/Catalog/Pages ${tree} 0 R>>`);
  const info = number();
  const date = pdfDate(now);
  object(info, `<</ModDate(${date})/CreationDate(${date})/Producer(${asInTheOrg ? ORG_PRODUCER : OWN_PRODUCER})>>`);

  const table = length;
  const entries = offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`);
  const id = () => randomBytes(16).toString('hex');
  write(latin1(
    `xref\n0 ${last + 1}\n0000000000 65535 f \n${entries.join('')}` +
      `trailer\n<</Info ${info} 0 R/ID [<${id()}><${id()}>]/Root ${catalog} 0 R/Size ${last + 1}>>\nstartxref\n${table}\n%%EOF\n`,
  ));
  return new Uint8Array(Buffer.concat(parts));
}
