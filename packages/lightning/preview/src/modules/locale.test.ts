// What the base components are told of the user's locale and language, which are two settings.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { i18nOf } from './locale.ts';
import { virtualModule } from './virtual.ts';
import type { Facts } from './facts.ts';

describe('@salesforce/i18n', () => {
  it('takes the first day of the week from the locale, 1 being Sunday', () => {
    expect(i18nOf('da_DK').firstDayOfWeek).toBe(2);
    expect(i18nOf('en_US').firstDayOfWeek).toBe(1);
    expect(i18nOf('en_GB').firstDayOfWeek).toBe(2);
  });

  it('gives each recorded locale what an org gives it', () => {
    const recorded = JSON.parse(readFileSync(new URL('../../../../conformance/cases/browser/i18n.expected.json', import.meta.url), 'utf8')) as { [locale: string]: { [key: string]: unknown } };
    for (const [locale, org] of Object.entries(recorded)) {
      const got = i18nOf(locale, String(org.timeZone), String(org.currency));
      for (const [key, value] of Object.entries(org)) {
        if (key in got) expect(got[key], `${locale} ${key}`).toEqual(value);
      }
      expect(got.unrecorded, locale).toBeUndefined();
    }
  });

  it('gives the digits of every numbering system an org gives', async () => {
    const recorded = JSON.parse(readFileSync(new URL('../../../../conformance/cases/browser/i18n.expected.json', import.meta.url), 'utf8')) as { en_US: { [key: string]: object } };
    const code = virtualModule('@salesforce/i18n/common.digits', { i18n: i18nOf() } as Facts);
    expect((await import(`data:text/javascript,${encodeURIComponent(code)}`)).default).toEqual(recorded.en_US['common.digits']);
  });

  it('reports a Gap at a format of a locale no org was asked about', () => {
    const facts = { i18n: i18nOf('it_IT') } as Facts;
    expect(virtualModule('@salesforce/i18n/dateTime.shortDateFormat', facts)).toContain('gap(');
    expect(virtualModule('@salesforce/i18n/dateTime.shortDateFormat', { i18n: i18nOf('da_DK') } as Facts)).not.toContain('gap(');
  });

  it("takes the language from the user of the page, not from the locale", () => {
    const facts = { i18n: i18nOf('da_DK') } as Facts;
    const lang = (user?: { language?: string }) => {
      const code = virtualModule('@salesforce/i18n/lang', facts).replace('export default ', 'return ').replace('const { user } = globalThis.__preview;', '');
      return new Function('user', code)(user);
    };
    expect(lang({ language: 'en_US' })).toBe('en-US');
    expect(lang({ language: 'da' })).toBe('da');
    expect(lang()).toBe('en-US');
  });
});
