// A made-up guide in the shape `pdftohtml -xml` prints Salesforce's: the same fonts and positions, none of their text.

const FONTS = {
  title: ['26', 'VAGRoundedStd-Light', '#000000'],
  type: ['24', 'VAGRoundedStd-Light', '#000000'],
  group: ['21', 'VAGRoundedStd-Light', '#000000'],
  member: ['18', 'VAGRoundedStd-Light', '#000000'],
  part: ['17', 'VAGRoundedStd-Light', '#000000'],
  label: ['15', 'VAGRoundedStd-Light', '#7c7d81'],
  head: ['15', 'VAGRoundedStd', '#424245'],
  bullet: ['15', 'VAGRoundedStd', '#009ddb'],
  text: ['15', 'MyriadPro-LightSemiCn', '#000000'],
  code: ['14', 'CourierNewPSMT', '#000000'],
  running: ['14', 'VAGRoundedStd-Light', '#000000'],
} as const;
type Font = keyof typeof FONTS;
const names = Object.keys(FONTS) as Font[];

/** One run: its font, its top and left edge, its text. Code is 11 px high and sits 3 px lower than text on its line. */
export const run = (font: Font, top: number, left: number, text: string): string => {
  const height = font === 'code' ? 11 : 15;
  const width = font === 'code' ? Math.round(text.length * 7.75) : text.length * 6;
  return `<text top="${top}" left="${left}" width="${width}" height="${height}" font="${names.indexOf(font)}">${text}</text>`;
};

export function page(number: number, ...runs: string[]): string {
  const fonts = number === 1 ? names.map((n, i) => `\t<fontspec id="${i}" size="${FONTS[n][0]}" family="GFEDCB+${FONTS[n][1]}" color="${FONTS[n][2]}"/>`) : [];
  return [`<page number="${number}" position="absolute" top="0" left="0" height="1188" width="918">`, ...fonts, ...runs, run('running', 1118, 444, String(number)), run('running', 56, 54, 'Made-up Guide'), '</page>'].join('\n');
}

type Tree = [title: string, page: number, children?: Tree[]];
const outline = (items: Tree[]): string => ['<outline>', ...items.flatMap(([title, at, children]) => [`<item page="${at}">${title}</item>`, ...(children ? [outline(children)] : [])]), '</outline>'].join('\n');

export const GUIDE_XML = [
  page(1, run('text', 200, 95, 'Version 68.0, Winter')),
  page(2, run('title', 100, 95, 'Made-up Guide'), run('title', 200, 95, 'Shop Namespace'), run('text', 240, 95, 'Types of the shop.')),
  page(
    3,
    run('type', 100, 95, 'Basket Class'),
    run('text', 140, 95, 'Holds what the customer picked. It is'),
    run('text', 160, 95, 'empty at first.'),
    run('group', 200, 95, 'Basket Methods'),
    run('label', 230, 95, 'IN THIS SECTION:'),
    run('text', 260, 116, 'put(item, count)'),
    run('text', 280, 116, 'Adds an item.'),
    run('member', 320, 95, 'put(item, count)'),
    run('text', 350, 95, 'Adds an item to the basket.'),
    run('part', 390, 95, 'Signature'),
    // The signature goes on over the page.
    run('code', 420, 95, 'public static Map&lt;String, Integer&gt;'),
  ),
  page(
    4,
    run('code', 110, 95, 'put(String item,'),
    run('code', 110, 230, 'Integer count)'),
    run('part', 150, 95, 'Parameters'),
    run('bullet', 180, 95, '•'),
    run('text', 180, 116, 'count:'),
    run('text', 207, 116, 'Type: Integer'),
    run('text', 234, 116, 'If count is negative, this method throws an exception.'),
    run('part', 280, 95, 'Example'),
    run('code', 310, 99, 'if (x == null) {'),
    run('code', 327, 115, 'Basket.put(null, 1);'),
    run('code', 344, 99, '}'),
    run('member', 390, 95, 'size'),
    run('text', 420, 95, 'The number of items, or null before the first.'),
    run('part', 460, 95, 'Signature'),
    run('code', 490, 95, 'public Integer size {get; set;}'),
    run('type', 540, 95, 'Colour Enum'),
    run('head', 580, 300, 'Description'),
    run('head', 580, 100, 'Value'),
    run('code', 612, 100, 'RED'),
    run('text', 610, 300, 'The colour of'),
    run('text', 630, 300, 'a tomato.'),
    run('code', 662, 100, 'GREEN'),
    run('text', 660, 300, 'Unripe.'),
    run('text', 710, 95, 'After the table.'),
  ),
  outline([['Made-up Guide', 2, [['Shop Namespace', 2, [['Basket Class', 3, [['Basket Methods', 3, [['put(item, count)', 3], ['size', 4]]]]], ['Colour Enum', 4]]]]]]),
].join('\n');
