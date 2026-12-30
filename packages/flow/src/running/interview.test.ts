import { describe, expect, it } from 'vitest';
import { string } from '@napex/apex-model';
import { fakeFlows, flow, listValue } from './fake-flow-host.ts';

const handsBack = (name: string, collection = false) => `<variables><name>${name}</name><dataType>String</dataType><isCollection>${collection}</isCollection><isInput>true</isInput><isOutput>true</isOutput></variables>`;
const trims = fakeFlows([flow('Trims', handsBack('vText') + handsBack('vList', true))]);

describe('the white space around a text input', () => {
  it.each([
    ['\t\r\n\f a  b ', 'a  b'],
    [' \u00a0x\u2003 ', '\u00a0x\u2003'],
    [' \n', ''],
  ])('of a Flow.Interview is cut up to the plain space: %j', (given, taken) => {
    expect(trims.start({ vText: string(given) }).get('vtext')).toEqual(string(taken));
  });

  it.each(['Picklist', 'Multipicklist'])('is cut off a %s input as a whole, and one of spaces is null', (dataType) => {
    const picks = fakeFlows([flow('Picks', handsBack('vText').replace('String', dataType))]);
    expect(['\ta ;  b ', '   '].map((given) => picks.start({ vText: string(given) }).get('vtext'))).toEqual([string('a ;  b'), null]);
  });

  it('stays in a text collection and in an Invocable.Action', () => {
    expect(trims.start({ vList: listValue([string(' x ')]) }).get('vlist')).toMatchObject({ v: { native: { items: [string(' x ')] } } });
    expect(trims.invoke({ vText: string(' x ') }).vText).toBe(' x ');
  });
});

describe('an Invocable.Action given a collection for a text collection', () => {
  const typed = (name: string, ...args: string[]) => {
    const texts = listValue([string('x')]);
    return { ...texts, v: { ...(texts as { v: object }).v, type: { name, args: args.map((arg) => ({ name: arg, args: [] })) } } } as unknown as typeof texts;
  };

  it('refuses a list of texts before the flow starts', () => {
    expect(trims.invoke({ vList: typed('List', 'String') })).toEqual({ fault: 'INVALID_INPUT' });
  });

  it.each([['Set', 'String'], ['Map', 'String', 'String']])('does not refuse a %s of texts, which no recording shows', (name, ...args) => {
    expect(trims.invoke({ vList: typed(name, ...args) })).not.toHaveProperty('fault');
  });
});
