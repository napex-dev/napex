import { stripVTControlCharacters } from 'node:util';
import { describe, expect, it } from 'vitest';
import type { ClassResult, MethodSummary, TestReport } from '@napex/project/testing';
import { failureBlock, severalClassesText, tallyOf, countsLine, verdictLines, warningLines } from './testreport.ts';

const method = (more: Partial<MethodSummary> = {}): MethodSummary => ({ name: 'pays', outcome: 'Pass', message: null, stackTrace: null, ms: 1, ...more });
const failed = (message: string, stackTrace = ''): MethodSummary => method({ outcome: 'Fail', message, stackTrace });
const gap = method({ outcome: 'Fail', notImplemented: 'not implemented: throw null', stoppedBy: 'gap' });
const setup = method({ outcome: 'Fail', notImplemented: 'not implemented: flow Pay', stoppedBy: 'setup' });
const cls = (methods: MethodSummary[], status: ClassResult['status'] = 'pass'): ClassResult => ({ target: 'PayTest', className: 'PayTest', status, methods, compileProblem: null, error: null, ms: 1 });

const places = { cwd: '/p', fileOf: (unit: string, kind: string) => (kind === 'class' && unit.startsWith('PayTest') ? '/p/src/PayTest.cls' : undefined) };
const plain = (text: string) => stripVTControlCharacters(text);
const lines = (text: string) => plain(text).split('\n').map((l) => l.trim()).filter(Boolean);
const report = (classes: ClassResult[], passed: boolean, summary = {}) => ({ classes, passed, summary: { ms: 1200, setup: [], gaps: [], ...summary } }) as unknown as TestReport;
const verdict = (classes: ClassResult[], passed = false) => lines(verdictLines(report(classes, passed)))[1]!.replace(/ {2,}/, ' | ');

describe('the verdict', () => {
  it.each([
    ['all passed', [cls([method(), method()])], true, '✓ All 2 tests passed | 1.2 s'],
    ['one passed', [cls([method()])], true, '✓ 1 test passed | 1.2 s'],
    ['a failure first', [cls([method(), failed('no'), gap], 'fail')], false, '✗ 1 failed · 1 passed · 1 gap | 1.2 s'],
    ['only stops', [cls([method(), gap, setup], 'not-implemented')], false, '◆ 1 setup problem · 1 gap · 1 passed | 1.2 s'],
    ['Gaps allowed', [cls([method(), gap], 'not-implemented')], true, '✓ 1 gap · 1 passed | 1.2 s'],
    ['a class without tests', [cls([method()]), cls([], 'empty')], false, '✗ 1 passed · 1 class without tests | 1.2 s'],
    ['a compile error', [cls([], 'compile-error')], false, '✗ 1 class did not compile · 0 passed | 1.2 s'],
    ['nothing ran', [], false, '✗ No tests ran | 1.2 s'],
  ] as const)('says %s', (_, classes, passed, text) => {
    expect(verdict([...classes], passed)).toBe(text);
  });
});

describe('a failure', () => {
  it('shows what was expected apart from the message, and where', () => {
    const block = failureBlock(failed('System.AssertException: Assertion Failed: Total: Expected: 1, Actual: 2', 'Class.PayTest.pays: line 7, column 1\nExternal entry point'), places, 'PayTest');
    expect(lines(block)).toEqual(['✗ PayTest › pays', 'Total', 'expected 1   got 2', 'src/PayTest.cls:7', 'External entry point']);
  });

  it('keeps a message whole that could be split in more than one way', () => {
    const text = 'Expected: a, Actual: b, Actual: c';
    expect(lines(failureBlock(failed(`System.AssertException: Assertion Failed: ${text}`), places))).toEqual(['✗ pays', text]);
  });

  it('keeps every line of a long message', () => {
    expect(lines(failureBlock(failed('System.DmlException: one\ntwo'), places))).toEqual(['✗ pays', 'System.DmlException: one', 'two']);
  });
});

describe('a run of several classes', () => {
  const text = (summary: object, verbose = false) => plain(severalClassesText(report([cls([gap], 'not-implemented')], false, summary), { ...places, verbose }).join('\n'));
  const gaps = Array.from({ length: 7 }, (_, i) => ({ feature: `feature ${i}`, kind: 'gap', classes: 1, methods: 1, example: 'PayTest' }));

  it('says how to fix a setup problem, apart from the Gaps', () => {
    const shown = text({ setup: [{ problem: 'the package bill is not loaded', fix: 'add --source', classes: 1, methods: 0, stops: ['PayTest'] }], gaps: gaps.slice(0, 1) });
    expect(shown).toMatch(/Setup[\s\S]*bill is not loaded[\s\S]*Fix: add --source[\s\S]*Gaps[\s\S]*1 test {2}feature 0/);
  });

  it('lists the first Gaps, and all with --verbose', () => {
    expect(text({ gaps })).toMatch(/feature 4[\s\S]*2 more with --verbose/);
    expect(text({ gaps }, true)).toContain('feature 6');
  });
});

describe('the warnings of a run', () => {
  const shown = (warnings: string[], verbose = false) => lines(warningLines(warnings, verbose).join('\n'));

  it('say what several have in common once, under the cases', () => {
    expect(shown(['flows A and B run on X: no order. Give one', 'events are late', 'flows C and D run on Y: no order. Give one', 'events are late'])).toEqual(['Warnings', 'flows A and B run on X', 'flows C and D run on Y', 'no order. Give one', 'events are late']);
  });

  it('list the first cases, and all with --verbose', () => {
    const many = Array.from({ length: 7 }, (_, i) => `flow ${i}: no order`);
    expect(shown(many)).toEqual(['Warnings', 'flow 0', 'flow 1', 'flow 2', 'flow 3', 'flow 4', '2 more with --verbose', 'no order']);
    expect(shown(many, true)).toContain('flow 6');
  });

  it('are left out when there are none', () => {
    expect(shown([])).toEqual([]);
  });
});

it('counts nothing for no classes', () => {
  expect(plain(countsLine(tallyOf([])))).toBe('0 passed');
});
