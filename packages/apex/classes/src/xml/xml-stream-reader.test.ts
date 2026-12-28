import { describe, expect, it } from 'vitest';
import { orgRuntime } from '@napex/project/org-kit';

const readAll = (xml: string, coalescing = false) => {
  const runtime = orgRuntime();
  runtime.loadClass(
    `@IsTest private class T { @IsTest static void a() {
      XmlStreamReader r = new XmlStreamReader(${xml});
      r.setCoalescing(${coalescing});
      List<Integer> lengths = new List<Integer>();
      while (r.hasNext()) { r.next(); if (r.isCharacters()) lengths.add(r.getText().length()); }
      System.assertEquals(new List<Integer>{ 9000 }, lengths);
    } }`,
    'T.cls',
  );
  const [method] = runtime.runTests('T').methods;
  return method!.notImplemented ?? method!.message ?? method!.outcome;
};

describe('XmlStreamReader, what no case can show', () => {
  it.each([
    ['a character XML does not allow', `'<a>\\u0001</a>'`],
    ['a malformed XML declaration', `'<?xml?><a/>'`],
    ['a text longer than the parser buffer', `'<a>' + 'x'.repeat(8192) + '</a>'`],
    ['a text with both a ] and a line break', `'<a>x]y\\nz</a>'`],
    ['a text the document ends in', `'<a>x'`],
    ['elements nested more than 120 deep', `'<a>'.repeat(121)`],
    ['a document type declaration of this shape', `'<!DOCTYPE a [<!ELEMENT a (b)>]><a/>'`],
    ['two attributes of one name in one namespace', `'<a xmlns:p="u" xmlns:q="u" p:k="1" q:k="2"/>'`],
    ['a line break across the first load of the parser', `'<a>' + 'x'.repeat(59) + '\\n\\r\\ny</a>'`],
  ])('stops at %s', (feature, xml) => {
    expect(readAll(xml)).toContain(feature);
  });

  it('reads a long text whole when coalescing', () => {
    expect(readAll(`'<a>' + 'x'.repeat(9000) + '</a>'`, true)).toBe('Pass');
  });
});
