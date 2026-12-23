import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { writePdf } from '../../stdlib/src/pdf-file.ts';
import { layoutPdf } from '../../stdlib/src/pdf-layout.ts';
import { orgRuntime } from './org-runtime.ts';

// What Blob.toPdf does with markup beyond the recorded kind (docs/explanation/design/language.md). The org's own files are cases encoding/022 to 028.

/** The file's maker and the text on each page. */
function read(html: string): { producer: string; pages: string[][] } {
  const file = Buffer.from(writePdf(layoutPdf(html)!, 0));
  const pages: string[][] = [];
  for (let at = file.indexOf('>>stream\n'); at >= 0; at = file.indexOf('>>stream\n', at + 1)) {
    const content = inflateSync(file.subarray(at + 9, file.indexOf('\nendstream', at))).toString('latin1');
    pages.push([...content.matchAll(/\((.*)\)Tj/g)].map((m) => m[1]!));
  }
  return { producer: /\/Producer\((.*)\)>>/.exec(file.toString('latin1'))![1]!, pages };
}

const ORG = 'iText 2.0.8 \\(by lowagie.com\\)';
const OWN = 'Napex: the text only, not the layout of the org';

const run = (body: string) => {
  const runtime = orgRuntime({ objects: [] });
  runtime.loadClass(`@IsTest private class T { @IsTest static void t() { ${body} } }`, 'T.cls');
  return runtime.runTests('T').methods[0]!;
};

describe('Blob.toPdf of markup the cases do not record', () => {
  it('names the org\'s library only for the recorded kind', () => {
    expect(read('<p class="x">a</p>').producer).toBe(ORG);
    for (const html of ['<h1>a</h1>', '<p style="color:red">a</p>', '<p align="right">a</p>', '<style>p{color:red}</style><p>a</p>', '<p>a<img src="x"/></p>']) {
      expect(read(html).producer, html).toBe(OWN);
    }
  });

  it('keeps the text of headings, tables and lists, and not that of scripts', () => {
    expect(read('<h1>T</h1><script>if (a < b) x()</script><table><tr><td>a</td><td>b</td></tr><tr><td>c</td></tr></table><ul><li>d</li><li>e</li></ul>').pages).toEqual([['T', 'a b', 'c', 'd', 'e']]);
  });

  it('breaks the page where a class of the style sheet does', () => {
    expect(read('<style>.pb{page-break-before:always}</style><p>a</p><div class="x pb"></div><p>b</p>').pages).toEqual([['a'], ['b']]);
  });

  it('takes long words and style sheets without rules', () => {
    expect(read(`<p>${'a'.repeat(200_000)}</p>`).pages[0]![0]).toHaveLength(200_000);
    expect(read(`<style>${'a '.repeat(50_000)}</style>x`).pages).toEqual([['x']]);
    expect(read('<style>/* x */ .pb{page-break-before:always}</style><p>a</p><div class="pb">b</div>').pages).toEqual([['a'], ['b']]);
  });

  it('is a Gap where the text would be lost or the org fails', () => {
    expect(run(`Blob.toPdf('<p style="font-family:Arial Unicode MS">\u65e5</p>');`).notImplemented).toContain('the font Arial Unicode MS');
    expect(run(`Blob.toPdf('<p style="font-family:Arial Unicode MS">&#26085;</p>');`).notImplemented).toContain('the font Arial Unicode MS');
    expect(run(`Blob.toPdf('<div style="page-break-after:always"></div>b');`).notImplemented).toContain('a page break after an empty first block');
  });
});
