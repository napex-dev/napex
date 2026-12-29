import { describe, expect, it } from 'vitest';
import { idSuffix, isId18 } from '@napex/apex-model';
import { maskIds } from '@napex/conformance';

describe('record Ids', () => {
  it('computes the 18-character suffix as the org does', () => {
    expect(idSuffix('0019X00002bd4K4')).toBe('QAI');
    expect(idSuffix('0039X00002K8XYZ')).toBe('QA3');
    expect(isId18('0069X00000jOMQUQA4')).toBe(true);
    expect(isId18('0069X00000jOMQUQA5')).toBe(false);
    expect(isId18('ABCDEFGHIJKLMNOPQR')).toBe(false);
  });

  it('masks Ids by key prefix and first appearance, in debug lines and the exception', () => {
    const run = {
      debug: [
        { line: 1, level: 'DEBUG', message: 'Account:{Name=Acme, Id=0019X00002bd4K4QAI}' },
        { line: 2, level: 'DEBUG', message: '0039X00002K8XYZQA3 0019X00002bd4K4QAI abcdefghijklmnopqr' },
      ],
      exception: { type: 'System.DmlException', message: 'Insert failed. First exception on row 0 with id 0019X00002bd4K4QAI', line: 3 },
    };
    const m = maskIds(run);
    expect(m.debug.map((d) => d.message)).toEqual(['Account:{Name=Acme, Id=<Id 001 #1>}', '<Id 003 #2> <Id 001 #1> abcdefghijklmnopqr']);
    expect(m.exception!.message).toBe('Insert failed. First exception on row 0 with id <Id 001 #1>');
  });

  it('masks the number of an error the org could not name', () => {
    const run = {
      debug: [{ line: 1, level: 'EXCEPTION', message: 'System.UnexpectedException: Salesforce System Error: 123-456 (-789) (-789)' }],
      exception: null,
    };
    expect(maskIds(run).debug[0]!.message).toBe('System.UnexpectedException: Salesforce System Error: <number>');
  });

  it('masks the size of a heap over the limit, which Napex approximates', () => {
    const run = { debug: [{ line: 0, level: 'EXCEPTION', message: 'System.LimitException: Apex heap size too large: 52503769' }], exception: null };
    expect(maskIds(run).debug[0]!.message).toBe('System.LimitException: Apex heap size too large: <bytes>');
  });
});
