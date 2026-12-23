// JSON.serialize of Database.DmlOptions and its headers (case json/036): the org's own member names and order, not the Apex field names.

import type { ApexObject, Value } from '@napex/plugin-api';

/** The JSON members of each type, in the order the org writes them: [JSON name, Apex field]. A name without a field (LocalizeErrors) is always null. */
const MEMBERS: Record<string, readonly (readonly [string, string | null])[]> = {
  DmlOptions: [
    ['OptAllOrNone', 'optAllOrNone'],
    ['LocalizeErrors', null],
    ['LocaleOptions', 'localeOptions'],
    ['EmailHeader', 'emailHeader'],
    ['DuplicateRuleHeader', 'duplicateRuleHeader'],
    ['AssignmentRuleHeader', 'assignmentRuleHeader'],
    ['AllowFieldTruncation', 'allowFieldTruncation'],
  ],
  EmailHeader: [
    ['TriggerUserEmail', 'triggerUserEmail'],
    ['TriggerOtherEmail', 'triggerOtherEmail'],
    ['TriggerAutoResponseEmail', 'triggerAutoResponseEmail'],
  ],
  DuplicateRuleHeader: [
    ['RunAsCurrentUser', 'runAsCurrentUser'],
    ['AllowSave', 'allowSave'],
  ],
  AssignmentRuleHeader: [
    ['UseDefaultRule', 'useDefaultRule'],
    ['AssignmentRuleId', 'assignmentRuleId'],
  ],
};

/** The members JSON writes for a DmlOptions or one of its headers, or undefined for any other object. */
export function dmlOptionsMembers(obj: ApexObject): [string, Value][] | undefined {
  const members = MEMBERS[obj.type.name.replace(/^Database\./, '')];
  if (!members) return undefined;
  return members.map(([name, field]) => [name, field === null ? null : (obj.fields.get(field) ?? null)]);
}
