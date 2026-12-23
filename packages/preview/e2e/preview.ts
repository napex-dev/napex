// What the browser tests share: a preview per worker over a copy of the fixture, and controls found by role, so that a test says what a user does and not how the page is built.
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { test as base, expect, type FrameLocator, type Locator, type Page } from '@playwright/test';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

interface Server {
  url: string;
  project: string;
}

export const test = base.extend<{ frame: FrameLocator; clean: void }, { server: Server }>({
  server: [
    async ({}, use) => {
      const folder = mkdtempSync(join(tmpdir(), 'napex-browser-'));
      const project = join(folder, 'project');
      cpSync(here('../test/fixture'), project, { recursive: true });
      const cli = ['--stack-size=4000', '--import', here('../../cli/src/preload.mjs'), here('../../cli/src/main.ts')];
      const child = spawn(process.execPath, [...cli, 'preview', '--seed', 'seed', '--port', '0', '--json'], { cwd: project, env: { ...process.env, NAPEX_NO_RC: '1', NAPEX_CACHE_DIR: join(folder, 'cache') } });
      let said = '';
      child.stderr.on('data', (d) => (said += d));
      const url = await new Promise<string>((done, failed) => {
        createInterface({ input: child.stdout }).on('line', (line) => {
          const entry = JSON.parse(line);
          if (entry.type === 'ready') done(new URL(entry.url).origin);
        });
        child.once('exit', (code) => failed(new Error(`the preview ended with ${code}: ${said}`)));
      });
      await use({ url, project });
      child.removeAllListeners('exit');
      const gone = new Promise((done) => child.once('exit', done));
      child.kill('SIGINT');
      await gone;
      rmSync(folder, { recursive: true, force: true });
    },
    { scope: 'worker' },
  ],
  baseURL: async ({ server }, use) => use(server.url),
  frame: async ({ page }, use) => use(page.frameLocator('iframe')),
  // What a test clicked is not the next one's: the data is the seed's and no state is saved.
  clean: [
    async ({ server }, use) => {
      await fetch(`${server.url}/api/reset`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      rmSync(join(server.project, 'napex-preview'), { recursive: true, force: true });
      await use();
    },
    { auto: true },
  ],
});

export { expect };

export const ACME = '001000000000001AAA';
export const CARD = `/c/accountCard?recordId=${ACME}&objectApiName=Account`;

/** Opens a component's page and waits for its component to be there. A worker's first one compiles the base components, which a CI machine takes long over. */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.frameLocator('iframe').locator('html')).toHaveAttribute('data-napex', 'ready', { timeout: 60_000 });
}

/** A control of a set of choices: a button that is pressed, or a radio that is checked. */
export const choice = (within: Page | Locator, name: string | RegExp) => {
  const named = { name, exact: typeof name === 'string' };
  return within.getByRole('button', named).or(within.getByRole('radio', named));
};

export async function expectChosen(control: Locator) {
  await expect(async () => {
    const [pressed, checked] = [await control.getAttribute('aria-pressed'), await control.getAttribute('aria-checked')];
    expect(pressed ?? checked).toBe('true');
  }).toPass();
}

/** Picks an option of a list, whether the page or the browser draws it. */
export async function pick(page: Page, label: string | RegExp, option: string | RegExp) {
  const control = page.getByLabel(label).first();
  if ((await control.evaluate((e) => e.tagName)) === 'SELECT') {
    const text = await control.locator('option').filter({ hasText: option }).first().textContent();
    return void (await control.selectOption({ label: text! }));
  }
  await control.click();
  await page.getByRole('option', { name: option }).first().click();
}

/** An item of the More menu. */
export async function more(page: Page, item: string | RegExp) {
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: item }).or(page.getByRole('button', { name: item })).click();
}

export const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });
export const calls = (page: Page) => page.getByRole('listbox', { name: 'Calls' }).getByRole('option');
