import { describe, expect, it } from 'vitest';
import { parseAnonymous, parseClass, parseTrigger } from './index.ts';

const inClass = (body: string) => () => parseClass(`public class C { void run() { ${body} } }`);

describe('an array of arrays the org refuses', () => {
  it('is a Gap in a position with no recording', () => {
    expect(inClass('Object x = -new String[2][];')).toThrow('not implemented: a sized array of arrays in this position');
  });

  it('is a Gap in anonymous Apex and in a trigger, which word it differently', () => {
    expect(() => parseAnonymous('Object x = new String[2][];')).toThrow('not implemented: an array of arrays refused in anonymous Apex');
    expect(() => parseAnonymous('Object x = new String[][2];')).toThrow('not implemented: an array of arrays refused in anonymous Apex');
    expect(() => parseTrigger('trigger T on Account (before insert) { Object x = new String[2][]; }')).toThrow('not implemented: an array of arrays refused in a trigger');
  });

  it('leaves the forms the org takes alone', () => {
    expect(() => parseAnonymous('Object x = new String[][]{};')).not.toThrow();
  });
});
