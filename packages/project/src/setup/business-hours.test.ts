import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';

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

  it('that recur start on the first day of their pattern', () => {
    const [row] = rowsWith('<holidays><endTime>12:00:00.000Z</endTime><isRecurring>true</isRecurring><name>Mondays</name><recurrenceDayOfWeek>Monday</recurrenceDayOfWeek><recurrenceInterval>1</recurrenceInterval><recurrenceStartDate>2061-01-01</recurrenceStartDate><recurrenceType>RecursWeekly</recurrenceType><startTime>10:00:00.000Z</startTime></holidays>', 'Holiday');
    expect(row).toMatchObject({ ActivityDate: '2061-01-03', RecurrenceStartDate: '2061-01-03', RecurrenceDayOfWeekMask: 2, IsAllDay: false, StartTimeInMinutes: 600, EndTimeInMinutes: 720, BusinessHours: '[]' });
  });
});
