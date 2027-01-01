import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { junitText } from './junit.ts';
import type { ClassResult, MethodSummary } from '@napex/project/testing';

const method = (name: string, more: Partial<MethodSummary> = {}): MethodSummary => ({ name, outcome: 'Pass', message: null, stackTrace: null, ms: 0, ...more });
const result = (className: string, more: Partial<ClassResult> = {}): ClassResult => ({ target: className, className, status: 'pass', methods: [], compileProblem: null, error: null, ms: 0, ...more });

const xmlOf = (classes: ClassResult[], allowGaps = false) => junitText({ classes, allowGaps });

describe('junitText', () => {
  it('notes what was left out on a testcase that passes and on one that does not', () => {
    const leftOut: MethodSummary['leftOut'] = ['Flow:A<B'];
    const xml = xmlOf([result('ATest', { methods: [method('passes', { leftOut }), method('fails', { outcome: 'Fail', message: 'no', leftOut })] })]);
    expect(xml).toContain('name="passes" time="0.000">\n      <system-out>left out: Flow:A&lt;B</system-out>\n    </testcase>');
    expect(xml).toContain('</failure>\n      <system-out>left out: Flow:A&lt;B</system-out>\n    </testcase>');
  });

  it('holds a testsuite per class and a testcase per method, each outcome its own, with times in seconds', () => {
    const xml = xmlOf([
      result('ATest', {
        ms: 1500,
        methods: [
          method('passes', { ms: 12.34 }),
          method('fails', { outcome: 'Fail', message: 'System.AssertException: Assertion Failed', stackTrace: 'Class.ATest.fails: line 3, column 1\nClass.A.b: line 1, column 1', ms: 2000 }),
          method('gap', { outcome: 'Fail', notImplemented: 'not implemented: Crypto.nope()' }),
        ],
      }),
      result('CrashTest', { status: 'crash', error: { message: 'TypeError: x is undefined', frames: ['at f (a.ts:1:1)'] } }),
      result('OldTest', { status: 'compile-error', compileProblem: 'Variable does not exist: n' }),
    ]);
    expect(xml).toBe(`<?xml version="1.0" encoding="UTF-8"?>
<testsuites tests="5" failures="1" errors="3" time="1.500">
  <testsuite name="ATest" tests="3" failures="1" errors="1" time="1.500">
    <testcase classname="ATest" name="passes" time="0.012"/>
    <testcase classname="ATest" name="fails" time="2.000">
      <failure message="System.AssertException: Assertion Failed" type="System.AssertException">System.AssertException: Assertion Failed
Class.ATest.fails: line 3, column 1
Class.A.b: line 1, column 1</failure>
    </testcase>
    <testcase classname="ATest" name="gap" time="0.000">
      <error message="not implemented: Crypto.nope()" type="Gap">not implemented: Crypto.nope()</error>
    </testcase>
  </testsuite>
  <testsuite name="CrashTest" tests="1" failures="0" errors="1" time="0.000">
    <testcase classname="CrashTest" name="CrashTest" time="0.000">
      <error message="TypeError: x is undefined" type="Crash">TypeError: x is undefined
at f (a.ts:1:1)</error>
    </testcase>
  </testsuite>
  <testsuite name="OldTest" tests="1" failures="0" errors="1" time="0.000">
    <testcase classname="OldTest" name="OldTest" time="0.000">
      <error message="Variable does not exist: n" type="CompileError">Variable does not exist: n</error>
    </testcase>
  </testsuite>
</testsuites>
`);
  });

  it("keeps where Napex is installed out of a crash, and still says which file and line", () => {
    const root = new URL('../../../../../', import.meta.url);
    const xml = xmlOf([
      result('CrashTest', {
        status: 'crash',
        error: {
          message: `Error: cannot read ${fileURLToPath(new URL('packages/apex/interpreter/x.json', root))}`,
          frames: [`at f (${new URL('packages/apex/interpreter/src/interpreter.ts', root).href}:12:3)`, 'at g (file:///opt/ci/node_modules/cross-spawn/index.js:1:2)'],
        },
      }),
    ]);
    expect(xml).toMatch(/cannot read packages[\\/]apex[\\/]interpreter[\\/]x\.json/);
    expect(xml).toContain('at f (packages/apex/interpreter/src/interpreter.ts:12:3)');
    expect(xml).toContain('at g (node_modules/cross-spawn/index.js:1:2)');
  });

  it('counts an allowed Gap as skipped, and everything else as before', () => {
    const xml = xmlOf(
      [result('ATest', { methods: [method('fails', { outcome: 'Fail', message: 'no' }), method('gap', { outcome: 'Fail', notImplemented: 'not implemented: Crypto.nope()' })] }), result('CrashTest', { status: 'crash', error: { message: 'TypeError', frames: [] } })],
      true,
    );
    expect(xml).toContain('<testsuites tests="3" failures="1" errors="1" skipped="1" ');
    expect(xml).toContain('<testsuite name="ATest" tests="2" failures="1" errors="0" skipped="1" ');
    expect(xml).toContain('<skipped message="not implemented: Crypto.nope()" type="Gap">not implemented: Crypto.nope()</skipped>');
    expect(xml).toContain('<testsuite name="CrashTest" tests="1" failures="0" errors="1" time=');
  });

  it('escapes quotes and markup, keeps line breaks in attributes, and replaces what XML cannot hold', () => {
    const message = 'say "a" & \'b\' <c>]]>\r\n\t\u0000\u0008\u001b\uD800\uFFFE 😀';
    const xml = xmlOf([result('T', { methods: [method('m', { outcome: 'Fail', message })] })]);
    expect(xml).toContain('message="say &quot;a&quot; &amp; &apos;b&apos; &lt;c&gt;]]&gt;&#13;&#10;&#9;\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD 😀"');
    expect(xml).toContain('>say "a" &amp; \'b\' &lt;c&gt;]]&gt;&#13;\n\t\uFFFD\uFFFD\uFFFD\uFFFD\uFFFD 😀</failure>');
  });

  it('gives a failure without a "Type: " in front of its message no type', () => {
    const xml = xmlOf([result('T', { methods: [method('m', { outcome: 'Fail', message: 'Script-thrown exception' })] })]);
    expect(xml).toContain('<failure message="Script-thrown exception">');
  });

  it('keeps a class without methods as a testsuite without testcases', () => {
    expect(xmlOf([result('EmptyTest', { status: 'empty' })])).toContain('<testsuite name="EmptyTest" tests="0" failures="0" errors="0" time="0.000">\n  </testsuite>');
  });

  it('makes one testsuite of a class that was asked for twice', () => {
    const xml = xmlOf([result('T', { ms: 1, methods: [method('a')] }), result('T', { ms: 2, methods: [method('b')] })]);
    expect(xml.match(/<testsuite /g)).toHaveLength(1);
    expect(xml).toContain('<testsuite name="T" tests="2" failures="0" errors="0" time="0.003">');
  });
});
