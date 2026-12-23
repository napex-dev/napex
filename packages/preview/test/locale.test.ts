// What the base components are told of the user's locale and language, which are two settings.

import { describe, expect, it } from 'vitest';
import { i18nOf } from '../src/locale.ts';
import { virtualModule } from '../src/virtual.ts';
import type { Facts } from '../src/facts.ts';

describe('@salesforce/i18n', () => {
  it('takes the first day of the week from the locale, 1 being Sunday', () => {
    expect(i18nOf('da_DK').firstDayOfWeek).toBe(2);
    expect(i18nOf('en_US').firstDayOfWeek).toBe(1);
    expect(i18nOf('en_GB').firstDayOfWeek).toBe(2);
  });

  it('writes a Danish date as an org does', () => {
    const got = i18nOf('da_DK');
    expect(got['dateTime.shortDateFormat']).toBe('dd-MM-yyyy');
    expect(got['dateTime.mediumDateFormat']).toBe('dd-MM-yyyy');
    expect(got['number.decimalSeparator']).toBe(',');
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
