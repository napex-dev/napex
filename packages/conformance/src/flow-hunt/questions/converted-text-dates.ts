// The text a flow writes for a date: every month name, and days below ten and halves of the day for the locales not yet asked (#183).
import { ask, assign, rec, ref, start, v } from '../ask.ts';
import { go } from '../fixtures.ts';

type User = readonly [zone: string, locale: string, language: string];

const user = ([zone, locale, language]: User) =>
  `User u = new User(LastName = 'hq', Alias = 'hq', Email = 'hq@example.com', Username = 'hq' + Crypto.getRandomLong() + '@example.com.hq', ProfileId = [SELECT Id FROM Profile WHERE Name = 'Standard User'].Id, TimeZoneSidKey = '${zone}', LocaleSidKey = '${locale}', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = '${language}');`;

const written = (name: string, type: string, users: Record<string, User>, values: Record<string, string>) =>
  ask(183, name, [v('vIn', type), rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Description', ref('vIn'))])],
    Object.fromEntries(Object.entries(users).flatMap(([who, as]) =>
      Object.entries(values).map(([key, value]) => [`${who}_${key}`, `${user(as)} System.runAs(u) { ${go(`'vIn' => ${value}, 'vRow' => new Case()`, 'vRow')} }`]))));

function item(assignToReference: string, value: unknown) {
  return { assignToReference, operator: 'Assign', value };
}

const months: Record<string, User> = {
  da: ['GMT', 'da_DK', 'da'], de: ['GMT', 'de_DE', 'de'], ch: ['GMT', 'de_CH', 'de'], fr: ['GMT', 'fr_FR', 'fr'], us_fr: ['GMT', 'en_US', 'fr'],
};
written('MonthName', 'Date', months, Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`m${i + 1}`, `Date.newInstance(2026, ${i + 1}, 15)`])));

const short: Record<string, User> = {
  jp: ['GMT', 'ja_JP', 'ja'], in: ['GMT', 'en_IN', 'en_US'], ca: ['GMT', 'en_CA', 'en_US'], ch: ['GMT', 'de_CH', 'de'],
};
const days = ['1, 1', '3, 4', '11, 9'];
written('ShortDay', 'Date', short, Object.fromEntries(days.map((d, i) => [`d${i}`, `Date.newInstance(2026, ${d})`])));
const times = ['0, 0, 0', '0, 5, 0', '9, 5, 7', '11, 59, 59', '12, 0, 0', '15, 30, 0', '23, 59, 59'];
written('ShortMoment', 'DateTime', short, Object.fromEntries([...days, '10, 15'].flatMap((d, i) => times.map((t, j) => [`d${i}t${j}`, `Datetime.newInstanceGmt(2026, ${d}, ${t})`]))));
