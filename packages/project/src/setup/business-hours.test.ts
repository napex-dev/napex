import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';
import { temporalOf } from '@napex/apex-model';
import { readSetupData } from './index.ts';
import { outcomes, projectFolder } from '../../test/project-folder.ts';

const DEFAULT = '<businessHours><active>true</active><default>true</default><name>Default</name><timeZoneId>America/Los_Angeles</timeZoneId></businessHours>';
const DAY = '<businessHours><active>true</active><default>false</default><mondayEndTime>17:00:00.000Z</mondayEndTime><mondayStartTime>09:00:00.000Z</mondayStartTime><name>Day</name><timeZoneId>Europe/Copenhagen</timeZoneId></businessHours>';

function rowsWith(settings: string, sobject: string) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-hours-'));
  const put = (path: string, body: string) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  };
  put('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  put('force-app/main/default/settings/BusinessHours.settings-meta.xml', `<BusinessHoursSettings xmlns="http://soap.sforce.com/2006/04/metadata">${settings}</BusinessHoursSettings>`);
  return openProject(dir).setupRecords('005SB1000000001AAA').find((s) => s.sobject === sobject)?.rows ?? [];
}

describe('business hours from source', () => {
  it('add their rows, and a Default from source replaces the one the org starts with', () => {
    const rows = rowsWith(DEFAULT + DAY, 'BusinessHours');
    expect(rows.map((r) => [r.Name, r.IsDefault])).toEqual([['Default', true], ['Day', false]]);
    expect(rows[1]).toMatchObject({ IsActive: true, TimeZoneSidKey: 'Europe/Copenhagen', MondayStartTime: '09:00:00.000Z', MondayEndTime: '17:00:00.000Z', SundayStartTime: null });
  });

  it('that are the default take it from the hours that were', () => {
    const rows = rowsWith(DAY.replace('<default>false', '<default>true'), 'BusinessHours');
    expect(rows.filter((r) => r.IsDefault).map((r) => r.Name)).toEqual(['Day']);
  });
});

describe('holidays from source', () => {
  it('name the business hours they close', () => {
    const [row] = rowsWith(`${DAY}<holidays><activityDate>2061-04-14</activityDate><businessHours>Day</businessHours><isRecurring>false</isRecurring><name>Closed</name></holidays>`, 'Holiday');
    expect(row).toMatchObject({ Name: 'Closed', ActivityDate: '2061-04-14', IsAllDay: true, IsRecurrence: false, BusinessHours: '["Day"]' });
  });

  it('that recur start on the first day of their pattern, at the time they start', () => {
    const folder = folderWith(WEEKLY);
    const { fields } = readSetupData(openProject(folder)).records.find((r) => r.sobject === 'Holiday')!;
    const day = (name: string) => temporalOf(fields.find((f) => f.name === name)!.value)!.key;
    const monday = Date.UTC(2061, 0, 3) / 86_400_000;
    expect([day('ActivityDate'), day('RecurrenceStartDate')]).toEqual([monday, monday + 10 / 24]);
  });
});

const folderWith = (holiday: string, test = '') =>
  projectFolder({
    'force-app/main/default/settings/BusinessHours.settings-meta.xml': `<BusinessHoursSettings xmlns="http://soap.sforce.com/2006/04/metadata">${DEFAULT}${DAY}${holiday}</BusinessHoursSettings>`,
    'force-app/main/default/classes/HoursTest.cls': `@IsTest private class HoursTest { @IsTest static void t() { ${test} } }`,
  });

const holiday = (body: string) => `<holidays><businessHours>Day</businessHours><name>Closed</name>${body}</holidays>`;
const WEEKLY = holiday('<endTime>12:00:00.000Z</endTime><isRecurring>true</isRecurring><recurrenceDayOfWeek>Monday</recurrenceDayOfWeek><recurrenceInterval>1</recurrenceInterval><recurrenceStartDate>2061-01-01</recurrenceStartDate><recurrenceType>RecursWeekly</recurrenceType><startTime>10:00:00.000Z</startTime>');
const MONDAY = "Id day = [SELECT Id FROM BusinessHours WHERE Name = 'Day'].Id; System.assertEquals(HOURS * 3600000L, BusinessHours.diff(day, Datetime.newInstanceGmt(2061, 1, 3), Datetime.newInstanceGmt(2061, 1, 4)));";
const openFor = (hours: number) => MONDAY.replace('HOURS', String(hours));
const onMonday = (times: string) => holiday(`<activityDate>2061-01-03</activityDate><isRecurring>false</isRecurring>${times}`);
const recurring = (pattern: string) => holiday(`<isRecurring>true</isRecurring><recurrenceStartDate>2061-01-03</recurrenceStartDate>${pattern}`);

describe('a run counts business hours', () => {
  it.each([
    ['the whole day', onMonday(''), 0],
    ['from ten to twelve', onMonday('<startTime>10:00:00.000Z</startTime><endTime>12:00:00.000Z</endTime>'), 6],
    ['from ten to twelve each Monday', WEEKLY, 6],
  ])('closed by a holiday %s', async (_, closed, hours) => {
    expect(await outcomes(folderWith(closed, openFor(hours)), 'HoursTest')).toEqual(['Pass']);
  });

  const UNFIT = 'whose recurrence fields do not fit its type';
  it.each([
    ['that ends at midnight', onMonday('<startTime>10:00:00.000Z</startTime><endTime>00:00:00.000Z</endTime>'), 'a Holiday that does not end after it starts'],
    ['that ends as it starts', onMonday('<startTime>10:00:00.000Z</startTime><endTime>10:00:00.000Z</endTime>'), 'a Holiday that does not end after it starts'],
    ['that starts at a time and has no end', onMonday('<startTime>10:00:00.000Z</startTime>'), 'a Holiday that is not all day and lacks a start or an end'],
    ['each week on no day', recurring('<recurrenceType>RecursWeekly</recurrenceType><recurrenceInterval>1</recurrenceInterval>'), UNFIT],
    ['each week at no interval', recurring('<recurrenceType>RecursWeekly</recurrenceType><recurrenceDayOfWeek>Monday</recurrenceDayOfWeek>'), UNFIT],
    ['each month on no day', recurring('<recurrenceType>RecursMonthly</recurrenceType><recurrenceInterval>1</recurrenceInterval>'), UNFIT],
    ['each month on no Monday in particular', recurring('<recurrenceType>RecursMonthlyNth</recurrenceType><recurrenceInterval>1</recurrenceInterval><recurrenceDayOfWeek>Monday</recurrenceDayOfWeek>'), UNFIT],
    ['each year in no month', recurring('<recurrenceType>RecursYearly</recurrenceType><recurrenceDayOfMonth>3</recurrenceDayOfMonth>'), UNFIT],
    ['that recurs in no way', recurring(''), 'a recurring Holiday without a RecurrenceType'],
    ['that ends before its first day', recurring('<recurrenceType>RecursWeekly</recurrenceType><recurrenceInterval>1</recurrenceInterval><recurrenceDayOfWeek>Tuesday</recurrenceDayOfWeek><recurrenceEndDate>2061-01-03</recurrenceEndDate>'), 'a recurring Holiday of source without a day before its end'],
  ])('and stops with a Gap at a holiday %s, but only when it counts them', async (_, closed, gap) => {
    expect(await outcomes(folderWith(closed, openFor(8)), 'HoursTest')).toEqual([expect.stringContaining(gap)]);
    expect(await outcomes(folderWith(closed, 'System.assertEquals(1, [SELECT Id FROM Holiday].size());'), 'HoursTest')).toEqual(['Pass']);
  });

  it('and a query that reads the first day of an incomplete recurrence stops with the same Gap', async () => {
    const test = 'Date day = [SELECT ActivityDate FROM Holiday].ActivityDate;';
    expect(await outcomes(folderWith(recurring('<recurrenceType>RecursWeekly</recurrenceType>'), test), 'HoursTest')).toEqual([expect.stringContaining(UNFIT)]);
  });
});
