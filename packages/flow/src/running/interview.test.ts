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

  it('stays in a text collection and in an Invocable.Action', () => {
    expect(trims.start({ vList: listValue([string(' x ')]) }).get('vlist')).toMatchObject({ v: { native: { items: [string(' x ')] } } });
    expect(trims.invoke({ vText: string(' x ') }).vText).toBe(' x ');
  });
});

it('an Invocable.Action refuses a list of texts before the flow starts', () => {
  const texts = listValue([string('x')]);
  const typed = { ...texts, v: { ...(texts as { v: object }).v, type: { name: 'List', args: [{ name: 'String', args: [] }] } } } as unknown as typeof texts;
  expect(trims.invoke({ vList: typed })).toEqual({ fault: 'INVALID_INPUT' });
});
