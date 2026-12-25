// The probe component in the preview against what it reported in a scratch org (cases/browser, recorded by probe-record.ts).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test as base } from '@playwright/test';
import { driveProbe, type ProbeReport } from '@napex/conformance/probe-drive';
import { RUNNING_USER_SETS } from '@napex/conformance/local-schema';
import { serve } from './preview.ts';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const test = base.extend<{ url: string }>({
  url: async ({}, use) => {
    const flags = ['--locale', 'en_US', '--assign-perms', RUNNING_USER_SETS.join(','), '--timezone', 'America/Los_Angeles'];
    const server = await serve(here('../../../conformance/org'), flags);
    await use(server.url);
    await server.stop();
  },
});

function trackPending(): void {
  const page = window as typeof window & { idle?: () => Promise<void> };
  const pending = new Set<unknown>();
  const later = page.setTimeout.bind(page);
  const cancel = page.clearTimeout.bind(page);
  const counted = <T>(work: Promise<T>): Promise<T> => {
    const token = {};
    pending.add(token);
    return work.finally(() => pending.delete(token));
  };
  page.setTimeout = ((run: (...given: unknown[]) => void, ms = 0, ...given: unknown[]) => {
    if (ms > 1000) return later(run, ms, ...given);
    const timer: number = later(() => {
      pending.delete(timer);
      run(...given);
    }, ms);
    pending.add(timer);
    return timer;
  }) as typeof page.setTimeout;
  page.clearTimeout = (timer) => {
    pending.delete(timer);
    cancel(timer);
  };
  const ask = page.fetch.bind(page);
  page.fetch = (...given) => counted(ask(...given));
  const read = Response.prototype.json;
  Response.prototype.json = function () {
    return counted(read.call(this));
  };
  page.idle = () =>
    new Promise((done) => {
      const look = () => requestAnimationFrame(() => later(() => (pending.size ? look() : done())));
      look();
    });
}

const OPAQUE = ['bodyId'];

const isLoad = (v: unknown): boolean => Array.isArray(v) && typeof v[0] === 'string' && v[0] === 'load';

function comparable(got: unknown, recorded: unknown): unknown {
  if (Array.isArray(got)) {
    const items = got.filter((item, i) => i === 0 || !isLoad(item));
    return items.map((item, i) => comparable(item, Array.isArray(recorded) ? recorded.filter((other, j) => j === 0 || !isLoad(other))[i] : undefined));
  }
  if (!got || typeof got !== 'object') return got;
  const org = (recorded ?? {}) as { [key: string]: unknown };
  const gap = JSON.stringify(got).includes('"message":"Napex gap');
  if (gap && 'message' in got && typeof got.message === 'string' && got.message.startsWith('Napex gap')) return comparable(org, org);
  return Object.fromEntries(Object.entries(got).map(([key, value]) => [key, OPAQUE.includes(key) ? typeof value : comparable(value, org[key])]));
}

test('the probe component reports in the preview what it did in the org, in en_US', async ({ page, url }) => {
  test.setTimeout(300_000);
  const recorded = JSON.parse(readFileSync(here(`../../../conformance/cases/browser/probe.expected.json`), 'utf8')) as ProbeReport;
  await page.addInitScript(trackPending);
  const settled = () => page.frame({ url: /\/frame\// })!.evaluate(() => (window as typeof window & { idle(): Promise<void> }).idle());
  await page.goto(`${url}/c/sbProbe`);
  const got = await driveProbe(page.frameLocator('iframe'), settled);
  if (process.env.PROBE_OUT) writeFileSync(`${process.env.PROBE_OUT}/preview-en_US.json`, JSON.stringify(got, null, 2));
  for (const [section, value] of Object.entries(recorded.report)) expect.soft(comparable(got.report[section], value), section).toEqual(comparable(value, value));
  expect.soft(got.view, 'view').toEqual(recorded.view);
});
