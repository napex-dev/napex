// Terminal output of a multi-class test run.

import pc from 'picocolors';
import { sym } from './format.ts';
import type { ClassResult, RunSummary } from './testrun.ts';

const ms = (n: number) => pc.dim(n < 1000 ? `${n} ms` : `${(n / 1000).toFixed(1)} s`);

/** A failure the org gives a user without the permission: a refused object or fields (docs/explanation/design/access.md). */
const ACCESS_DENIED = /Access to entity '|fields being inaccessible|insufficient access rights on object/;

/** What to try, printed once after a run in which a test failed for lack of access: give the running user the permissions the org's has. */
export function accessHint(messages: (string | null | undefined)[]): string | undefined {
  if (!messages.some((m) => m && ACCESS_DENIED.test(m))) return undefined;
  return pc.yellow(` A test failed for lack of access. The running user holds only the permissions it is given: assign the permission sets the tests need with --assign-perms <set,set> or --assign-psg <group> (or apexTestAccess.permissionSets in sfdx-project.json), or wrap the code in System.runAs.`);
}

/** One class: a symbol, its name, and its counts. */
export function classLine(r: ClassResult): string {
  const failed = r.methods.filter((m) => m.outcome === 'Fail');
  const gaps = failed.filter((m) => m.notImplemented).length;
  const pass = r.methods.length - failed.length;
  const symbol = { pass: sym.pass, fail: sym.fail, 'compile-error': sym.fail, crash: sym.fail, 'not-implemented': sym.todo, empty: sym.none }[r.status];
  const detail =
    r.status === 'crash'
      ? pc.red(`crashed: ${r.error?.message ?? ''}`)
      : r.status === 'compile-error'
        ? pc.red(`compile error: ${r.compileProblem ?? ''}`)
        : r.status === 'empty'
          ? pc.dim('no test methods')
          : [pc.green(`${pass} pass`), failed.length - gaps ? pc.red(`${failed.length - gaps} fail`) : pc.dim('0 fail'), gaps ? pc.yellow(`${gaps} not implemented`) : pc.dim('0 not implemented')].join(pc.dim(' · '));
  return ` ${symbol} ${r.className}  ${detail}  ${ms(r.ms)}`;
}

/** The methods that did not pass, indented under their class (--verbose). */
export function methodLines(r: ClassResult): string[] {
  const out = r.methods
    .filter((m) => m.outcome === 'Fail')
    .map((m) => `     ${m.notImplemented ? sym.todo : sym.fail} ${m.name}  ${pc.dim(m.notImplemented ?? m.message ?? '')}`);
  if (r.error) out.push(...r.error.frames.map((f) => `     ${pc.dim(f)}`));
  return out;
}

export function summaryBlock(s: RunSummary, elapsedMs: number, top = 15): string {
  const lines = [
    '',
    ` ${pc.bold(`${s.passing}/${s.classes} classes fully passing`)}` +
      pc.dim(` · ${s.failing} failing · ${s.notImplemented} blocked by gaps · ${s.empty} without tests · ${s.compileErrors} compile errors · ${s.crashed} crashed`),
    ` methods: ${pc.green(`${s.methods.pass} pass`)}${pc.dim(' · ')}${s.methods.fail ? pc.red(`${s.methods.fail} fail`) : pc.dim('0 fail')}${pc.dim(' · ')}${pc.yellow(`${s.methods.notImplemented} not implemented`)}  ${ms(Math.round(elapsedMs))}`,
  ];
  if (s.gaps.length) {
    lines.push('', ` ${pc.bold('top gaps')} ${pc.dim('(classes blocked · methods)')}`);
    for (const g of s.gaps.slice(0, top)) lines.push(`  ${String(g.classes).padStart(4)} ${pc.dim(String(g.methods).padStart(5))}  ${g.feature}`);
    if (s.gaps.length > top) lines.push(pc.dim(`  ... ${s.gaps.length - top} more (--json)`));
  }
  return lines.join('\n');
}
