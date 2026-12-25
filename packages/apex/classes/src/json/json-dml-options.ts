// JSON.serialize of Database.DmlOptions and its headers (case json/036): the org's own member names and order, not the Apex field names.

import type { ApexObject, JsonValue, NativeContext, Value } from '@napex/apex-model';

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

export function dmlOptionsJson(_ctx: NativeContext, self: ApexObject, suppressNulls: boolean): JsonValue {
  const members = MEMBERS[self.type.name.replace(/^Database\./, '')]!.map(([name, field]): [string, Value] => [name, field === null ? null : (self.fields.get(field) ?? null)]);
  return { members: suppressNulls ? members.filter(([, value]) => value !== null) : members };
}
