import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { indexGuide, lookup, openDocs, parseSignature, type OpenedIndex } from '@napex/docs';
import { GUIDE_XML } from './guide-xml.ts';

const built = indexGuide({ name: 'salesforce_apex_reference_guide', title: 'Made-up Guide', fileDepth: 3 }, GUIDE_XML);
const textOf = (file: string) => built.files.find((f) => f.file.endsWith(file))!.text;

describe('a guide as Markdown', () => {
  it('finds every bookmark, the release and a file per class', () => {
    expect(built).toMatchObject({ version: '68.0', pages: 4, lost: [] });
    expect(built.files.map((f) => f.file.split('/').slice(1).join('/'))).toEqual(['made-up-guide.md', 'shop-namespace.md', 'shop-namespace/basket-class.md', 'shop-namespace/colour-enum.md']);
  });

  it('joins the lines of a paragraph, drops the page furniture and the list of contents, and marks the pages', () => {
    const text = textOf('basket-class.md');
    expect(text).toContain('Holds what the customer picked. It is empty at first.');
    expect(text).toContain('<!-- page 4 -->');
    expect(text).not.toMatch(/IN THIS SECTION|Made-up Guide|^4$/m);
    expect(text).toContain('- count:\n\n  Type: Integer\n\n  If count is negative, this method throws an exception.');
    expect(text).toContain('if (x == null) {\n  Basket.put(null, 1);\n}');
  });

  it('keeps a table row together, and ends the table at the margin', () => {
    expect(textOf('colour-enum.md')).toContain('| Value | Description |\n| --- | --- |\n| RED | The colour of a tomato. |\n| GREEN | Unripe. |\n\nAfter the table.');
  });
});

describe('the members', () => {
  it('have a signature read over a page break, and what the text says of exceptions and null', () => {
    expect(built.members).toMatchObject([
      {
        namespace: 'Shop',
        className: 'Basket',
        name: 'put',
        signature: 'public static Map<String, Integer> put(String item, Integer count)',
        isStatic: true,
        type: 'Map<String,Integer>',
        params: [{ type: 'String', name: 'item' }, { type: 'Integer', name: 'count' }],
        description: 'Adds an item to the basket.',
        exceptions: ['If count is negative, this method throws an exception.'],
        // The example's null is not something the text says.
        nulls: [],
        page: 3,
      },
      { name: 'size', params: null, type: 'Integer', exceptions: [], nulls: ['The number of items, or null before the first.'], page: 4 },
    ]);
  });

  it.each([
    ['public List<T>(Set<T> setToCopy)', { name: 'List', type: null, params: [{ type: 'Set<T>', name: 'setToCopy' }] }],
    ['public InboundEmail.BinaryAttachment()', { name: 'BinaryAttachment', type: null, params: [] }],
    ['public Schema.SObjectType getSObjectType()', { name: 'getSObjectType', type: 'Schema.SObjectType', params: [] }],
    ['public Database.Error[] getErrors()', { name: 'getErrors', type: 'Database.Error[]', params: [] }],
    ['public static void go(Map<String, List<Id>> a, Integer b)', { name: 'go', type: 'void', params: [{ type: 'Map<String,List<Id>>', name: 'a' }, { type: 'Integer', name: 'b' }] }],
  ])('parse %s', (printed, expected) => {
    expect(parseSignature(printed)).toMatchObject(expected);
  });
});

describe('a lookup', () => {
  let opened: OpenedIndex;
  beforeAll(() => {
    const dir = mkdtempSync(join(tmpdir(), 'sb-docs-'));
    for (const f of built.files) {
      mkdirSync(dirname(join(dir, f.file)), { recursive: true });
      writeFileSync(join(dir, f.file), f.text);
    }
    opened = { dir, index: { version: '68.0', guides: [], topics: built.topics, members: built.members } };
  });

  it('finds a member with or without its namespace, in any case, and by its parameter types', () => {
    for (const q of ['Basket.put', 'shop.basket.PUT', 'Basket.put(String, Integer)', 'put']) expect(lookup(opened, q)).toMatchObject({ found: 'member', members: [{ name: 'put' }] });
  });

  it('finds a type with its members', () => {
    expect(lookup(opened, 'Basket')).toMatchObject({ found: 'type', types: [{ namespace: 'Shop', name: 'Basket', members: [{ name: 'put' }, { name: 'size' }] }] });
  });

  it('answers an enum value with its table row', () => {
    expect(lookup(opened, 'Colour.RED')).toMatchObject({ found: 'type-only', member: 'red', mentions: [{ text: '| RED | The colour of a tomato. |' }] });
  });

  it('says when a documented type has no such member, and where one of that name is documented', () => {
    expect(lookup(opened, 'Basket.frobnicate')).toMatchObject({ found: 'type-only', mentions: [], elsewhere: [] });
    expect(lookup(opened, 'Colour.size')).toMatchObject({ found: 'type-only', mentions: [], elsewhere: [{ className: 'Basket' }] });
    expect(lookup(opened, 'Account.size')).toMatchObject({ found: 'elsewhere', elsewhere: [{ className: 'Basket' }] });
  });

  it('falls back to a topic, then to the text, and says when there is nothing', () => {
    expect(lookup(opened, 'basket methods')).toMatchObject({ found: 'topic', topics: [{ title: 'Basket Methods' }] });
    expect(lookup(opened, 'customer picked')).toMatchObject({ found: 'text', total: 1, hits: [{ topic: { title: 'Basket Class' } }] });
    expect(lookup(opened, 'put', { textOnly: true }).found).toBe('text');
    expect(lookup(opened, 'zebra')).toEqual({ found: 'nothing' });
  });

  it('says how to build an index that is not there', () => {
    expect(() => openDocs()).toThrow('napex docs build');
  });
});
