// What a person does on the probe component's page, the same against the org and against the preview.
import type { Page } from '@playwright/test';
import { setTimeout as sleep } from 'node:timers/promises';

export interface ProbeReport {
  report: { [section: string]: unknown };
  view: { [field: string]: string };
}

const PATIENCE = 120_000;

export type Settle = () => Promise<unknown>;

export async function readReport(page: Pick<Page, 'locator'>): Promise<{ [section: string]: unknown }> {
  const report = page.locator('pre[data-report]');
  await report.waitFor({ state: 'attached', timeout: PATIENCE });
  return JSON.parse((await report.textContent())!);
}

const SEARCHES = {
  'search-plain': ['Zorv', 'z', ' Word', ' Word ', 'Zo%v', 'Z_rv', 'nothing such'],
  'search-matching': ['Qelm', 'elm'],
};

const NOTHING_FOUND = 'No matching records';

async function offered(page: Pick<Page, 'locator'>, term: string, settle: Settle): Promise<string> {
  const input = page.locator('lightning-record-picker input');
  await input.click();
  await input.fill(term);
  await settle();
  const options = await page.locator('lightning-record-picker [role="option"]').allInnerTexts();
  return options.map((text) => text.replace(/\s+/g, ' ').trim()).filter((text) => text !== NOTHING_FOUND).join(' | ');
}

export async function driveProbe(page: Pick<Page, 'locator'>, settle: Settle = () => sleep(4000)): Promise<ProbeReport> {
  const view: ProbeReport['view'] = {};
  const next = () => page.locator('button[data-next]').click();
  const nextKeepingFocus = () => page.locator('button[data-next]').dispatchEvent('click');

  const search = async (step: keyof typeof SEARCHES) => {
    for (const term of SEARCHES[step]) view[`${step} ${JSON.stringify(term)}`] = await offered(page, term, settle);
    await page.locator('lightning-record-picker input').blur();
    await nextKeepingFocus();
  };

  const wrong = async (step: string) => {
    const input = page.locator('lightning-record-picker input');
    const open = (await input.count()) > 0 && (await input.isEnabled());
    view[step] = open ? await offered(page, 'Zorv', settle) : 'nothing to type into';
    await nextKeepingFocus();
  };

  const edit = async (value: string, button: 'cancel' | 'submit') => {
    const form = page.locator('lightning-record-form');
    await form.locator('button').first().click();
    await form.locator('input[name="Name"]').fill(value);
    await settle();
    await form.locator(`button[name="${button}"]`).click();
    await settle();
  };

  const steps: { [step: string]: () => Promise<void> } = {
    settle: async () => {
      await settle();
      await nextKeepingFocus();
    },
    'clear-picker': async () => {
      await page.locator('lightning-record-picker button').first().click();
      await next();
    },
    'search-plain': () => search('search-plain'),
    'search-matching': () => search('search-matching'),
    'wrong-object': () => wrong('wrong-object'),
    'wrong-displayField': () => wrong('wrong-displayField'),
    'wrong-matchingField': () => wrong('wrong-matchingField'),
    'type-name': async () => {
      const name = page.locator('lightning-input-field[data-id="name"] input');
      await name.fill('typed');
      await name.press('Tab');
      await page.locator('lightning-input-field[data-id="yes"] input[type="checkbox"]').press('Space');
      await next();
    },
    'read-view': async () => {
      for (const wrapper of await page.locator('div[data-text]').all()) view[(await wrapper.getAttribute('data-text'))!] = (await wrapper.innerText()).replace(/\s+/g, ' ').trim();
      await next();
    },
    'edit-record-form': async () => {
      await edit('Sb Probe cancelled', 'cancel');
      await edit('Sb Probe edited', 'submit');
      await next();
    },
  };

  const report = page.locator('pre[data-report]');
  for (let turn = 1; ; turn++) {
    const reached = page.locator(`pre[data-turn="${turn}"]`);
    await reached.or(report).first().waitFor({ state: 'attached', timeout: PATIENCE });
    if (await report.count()) break;
    await steps[(await reached.textContent())!]!();
  }

  return { report: await readReport(page), view };
}
