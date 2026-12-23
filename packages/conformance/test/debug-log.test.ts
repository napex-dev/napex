import { describe, expect, it } from 'vitest';
import { parseDebugLog } from '@napex/conformance';

describe('parseDebugLog', () => {
  it('extracts USER_DEBUG lines, including multi-line messages', () => {
    const log = [
      '64.0 APEX_CODE,DEBUG',
      '10:00:00.0 (1)|EXECUTION_STARTED',
      '10:00:00.0 (2)|USER_DEBUG|[1]|DEBUG|hello',
      '10:00:00.0 (3)|USER_DEBUG|[2]|DEBUG|line one',
      'line two',
      '10:00:00.0 (4)|CUMULATIVE_LIMIT_USAGE',
      '',
    ].join('\n');
    expect(parseDebugLog(log)).toEqual([
      { line: 1, level: 'DEBUG', message: 'hello' },
      { line: 2, level: 'DEBUG', message: 'line one\nline two' },
    ]);
  });

  it('keeps a newline that ends a message', () => {
    const log = [
      '10:00:00.0 (2)|USER_DEBUG|[1]|DEBUG|a',
      '',
      '10:00:00.0 (3)|USER_DEBUG|[2]|DEBUG|b',
      '',
    ].join('\n');
    expect(parseDebugLog(log)).toEqual([
      { line: 1, level: 'DEBUG', message: 'a\n' },
      { line: 2, level: 'DEBUG', message: 'b' },
    ]);
  });

  it('decodes the &#124; the org writes for a pipe, and nothing else', () => {
    const log = [
      '10:00:00.0 (2)|USER_DEBUG|[1]|DEBUG|int &#124;= 15',
      '10:00:00.0 (3)|USER_DEBUG|[2]|DEBUG|&lt;&amp;&gt;',
      '',
    ].join('\n');
    expect(parseDebugLog(log)).toEqual([
      { line: 1, level: 'DEBUG', message: 'int |= 15' },
      { line: 2, level: 'DEBUG', message: '&lt;&amp;&gt;' },
    ]);
  });
});
