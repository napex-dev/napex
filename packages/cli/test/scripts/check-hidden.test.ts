// The repository check that refuses new swallowed errors and new `any` types.

import { describe, expect, it } from 'vitest';
import { folderWith, runScript } from '../repo-script';

const check = (files: Record<string, string>, ...args: string[]) => {
  const root = folderWith(files);
  return { root, ...runScript('check-hidden.mjs', '--root', root, ...args) };
};
const baseline = (counts: object) => ({ 'scripts/hidden-baseline.json': JSON.stringify(counts) });
const none = { catch: {}, any: {} };

describe('a catch that swallows its error', () => {
  it.each([
    ['rethrows what it does not handle', 'try { a(); } catch { throw new Error("no"); }'],
    ['uses the error', 'try { a(); } catch (error) { report(error); }'],
    ['uses a part of the error', 'try { a(); } catch ({ message }) { report(message); }'],
    ['is a promise handler that uses the error', 'a().catch((error) => report(error));'],
    ['is a promise handler given by name', 'a().catch(report);'],
  ])('passes when it %s', (_, source) => {
    const r = check({ 'src/a.ts': source, ...baseline(none) });
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
  });

  it.each([
    ['does nothing', 'try { a(); } catch {}'],
    ['answers without the error', 'try { a(); } catch (error) { return null; }'],
    ['only reads a property of the same name', 'try { a(); } catch (error) { report(state.error); }'],
    ['only throws inside a function it does not call', 'try { a(); } catch { later(() => { throw new Error(); }); }'],
    ['is a promise handler without the error', 'a().catch(() => undefined);'],
  ])('is refused when it %s', (_, source) => {
    const r = check({ 'src/a.ts': source, ...baseline(none) });
    expect(r.stderr).toContain('src/a.ts has 1 swallowed error, and may have 0');
    expect(r.stderr).toContain('src/a.ts:1');
    expect(r.stderr).toContain('Handle the case you expect and throw the rest');
    expect(r.status).toBe(1);
  });
});

describe('the any type', () => {
  it('passes unknown', () => {
    const r = check({ 'src/a.ts': 'export const a = (x: unknown) => x;', ...baseline(none) });
    expect(r.status, r.stderr).toBe(0);
  });

  it('is refused, with what to write instead', () => {
    const r = check({ 'src/a.ts': 'export const a = (x: any) => x as any;', ...baseline(none) });
    expect(r.stderr).toContain('src/a.ts has 2 `any` types, and may have 0');
    expect(r.stderr).toContain('unknown');
    expect(r.status).toBe(1);
  });
});

describe('the baseline', () => {
  const two = 'let a: any; let b: any;';

  it('lets through what a file already has', () => {
    const r = check({ 'src/a.ts': two, ...baseline({ catch: {}, any: { 'src/a.ts': 2 } }) });
    expect(r.status, r.stderr).toBe(0);
  });

  it('has to be lowered when a file has fewer', () => {
    const r = check({ 'src/a.ts': two, ...baseline({ catch: { 'src/gone.ts': 1 }, any: { 'src/a.ts': 3 } }) });
    expect(r.stderr).toContain('npm run check:hidden -- --update');
    expect(r.status).toBe(1);
  });

  it('is lowered by --update, which never raises it', () => {
    const lowered = check({ 'src/a.ts': two, ...baseline({ catch: {}, any: { 'src/a.ts': 3 } }) }, '--update');
    expect(lowered.status, lowered.stderr).toBe(0);
    expect(JSON.parse(lowered.read('scripts/hidden-baseline.json'))).toEqual({ catch: {}, any: { 'src/a.ts': 2 } });

    const raised = check({ 'src/a.ts': two, ...baseline({ catch: {}, any: { 'src/a.ts': 1 } }) }, '--update');
    expect(raised.status).toBe(1);
    expect(JSON.parse(raised.read('scripts/hidden-baseline.json'))).toEqual({ catch: {}, any: { 'src/a.ts': 1 } });
  });
});
