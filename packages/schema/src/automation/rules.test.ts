import { describe, expect, it } from 'vitest';
import { schemaOf, put, xmlns, type Files } from '../../test/source-folder.ts';

const tmp = (): Files => ({});

const validationRule = (name: string, formula: string, extra = '', active = true) =>
  `<ValidationRule ${xmlns}><fullName>${name}</fullName><active>${active}</active><errorConditionFormula>${formula}</errorConditionFormula>${extra}<errorMessage>${name} failed.</errorMessage></ValidationRule>`;

const duplicateRule = (matchingRule: string, extra = '', active = true) => `<DuplicateRule ${xmlns} xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <actionOnInsert>Block</actionOnInsert><actionOnUpdate>Allow</actionOnUpdate><alertText>Same code.</alertText>
  <duplicateRuleMatchRules><matchRuleSObjectType>Dupe__c</matchRuleSObjectType><matchingRule>${matchingRule}</matchingRule><objectMapping xsi:nil="true"/></duplicateRuleMatchRules>
  <isActive>${active}</isActive><masterLabel>Block</masterLabel><operationsOnUpdate>Alert</operationsOnUpdate><operationsOnUpdate>Report</operationsOnUpdate><sortOrder>1</sortOrder>${extra}
</DuplicateRule>`;

const matchingRules = `<MatchingRules ${xmlns}>
  <matchingRules><fullName>By_Code</fullName><label>By code</label><booleanFilter>1 OR 2</booleanFilter>
    <matchingRuleItems><blankValueBehavior>NullNotAllowed</blankValueBehavior><fieldName>Code__c</fieldName><matchingMethod>Exact</matchingMethod></matchingRuleItems>
    <matchingRuleItems><fieldName>Name</fieldName><matchingMethod>CompanyName</matchingMethod></matchingRuleItems>
    <ruleStatus>Active</ruleStatus></matchingRules>
  <matchingRules><fullName>Draft_Rule</fullName><label>Draft</label><ruleStatus>Inactive</ruleStatus></matchingRules>
</MatchingRules>`;

function sourceFolder(): Files {
  const root = tmp();
  const objects = 'force-app/main/default/objects';
  put(root, `${objects}/Rule__c/validationRules/Needs_Rate.validationRule-meta.xml`, validationRule('Needs_Rate', 'AND(ISBLANK(Rate__c), Parent__r.Locked__c)', '<errorDisplayField>Kind__c</errorDisplayField>'));
  put(root, `${objects}/Rule__c/validationRules/Guarded.validationRule-meta.xml`, validationRule('Guarded', '$Setup.Guard__c.On__c &amp;&amp; Rate__c &lt; 1'));
  put(root, `${objects}/Rule__c/validationRules/Off.validationRule-meta.xml`, validationRule('Off', 'true', '', false));
  put(root, `${objects}/Account/validationRules/No_Test.validationRule-meta.xml`, validationRule('No_Test', 'Name = "test"'));
  put(root, 'force-app/main/default/duplicateRules/Dupe__c.Block.duplicateRule-meta.xml', duplicateRule('By_Code'));
  put(root, 'force-app/main/default/duplicateRules/Dupe__c.Off.duplicateRule-meta.xml', duplicateRule('By_Code', '', false));
  put(root, 'force-app/main/default/matchingRules/Dupe__c.matchingRule-meta.xml', matchingRules);
  return root;
}

describe('rules from source', () => {
  it('reads the active validation rules of an object, by name, with the formula, message and error field', () => {
    const objects = schemaOf(sourceFolder()).objects;
    expect(objects.find((o) => o.name === 'Rule__c')!.validationRules).toEqual([
      { name: 'Guarded', formula: '$Setup.Guard__c.On__c && Rate__c < 1', message: 'Guarded failed.' },
      { name: 'Needs_Rate', formula: 'AND(ISBLANK(Rate__c), Parent__r.Locked__c)', message: 'Needs_Rate failed.', field: 'Kind__c' },
    ]);
    const account = objects.find((o) => o.name === 'Account')!;
    expect(account.partial).toBe(true);
    expect(account.validationRules).toEqual([{ name: 'No_Test', formula: 'Name = "test"', message: 'No_Test failed.' }]);
  });

  it('reads active duplicate rules and matching rules onto their object', () => {
    const dupe = schemaOf(sourceFolder()).objects.find((o) => o.name === 'Dupe__c')!;
    expect(dupe.duplicateRules).toEqual([
      { name: 'Block', onInsert: 'Block', onUpdate: 'Allow', operationsOnUpdate: ['Alert', 'Report'], alertText: 'Same code.', sortOrder: 1, matchRules: [{ object: 'Dupe__c', name: 'By_Code' }] },
    ]);
    expect(dupe.matchingRules).toEqual([
      { name: 'By_Code', label: 'By code', filterLogic: '1 OR 2', items: [{ field: 'Code__c', method: 'Exact', blank: 'NullNotAllowed' }, { field: 'Name', method: 'CompanyName' }] },
    ]);
  });

  it('keeps a duplicate rule\'s filter logic, and marks mapped fields', () => {
    const root = tmp();
    const filter = '<duplicateRuleFilter><booleanFilter>1</booleanFilter><duplicateRuleFilterItems><field>Name</field><operation>equals</operation><value>x</value><sortOrder>1</sortOrder><table>Dupe__c</table></duplicateRuleFilterItems></duplicateRuleFilter>';
    put(root, 'duplicateRules/Dupe__c.Filtered.duplicateRule', duplicateRule('By_Code', filter).replace('<objectMapping xsi:nil="true"/>', '<objectMapping><inputObject>Lead</inputObject><outputObject>Dupe__c</outputObject></objectMapping>'));
    const rule = schemaOf(root).objects.find((o) => o.name === 'Dupe__c')!.duplicateRules![0]!;
    expect(rule).toMatchObject({ name: 'Filtered', filterLogic: '1', filter: [{ field: 'Name', operation: 'equals', value: 'x' }], matchRules: [{ object: 'Dupe__c', name: 'By_Code', mapped: true }] });
  });

  it('keeps the conditions of a filter, and marks one with an operation it does not know', () => {
    const root = tmp();
    const item = (op: string, value: string, order: number) => `<duplicateRuleFilterItems><field>Name</field><operation>${op}</operation><value>${value}</value><sortOrder>${order}</sortOrder><table>Dupe__c</table></duplicateRuleFilterItems>`;
    const nil = '<booleanFilter xsi:nil="true"/>';
    put(root, 'duplicateRules/Dupe__c.Kept.duplicateRule', duplicateRule('By_Code', `<duplicateRuleFilter>${nil}${item('notEqual', 'skip', 1)}${item('equals', '', 2)}</duplicateRuleFilter>`));
    put(root, 'duplicateRules/Dupe__c.Other.duplicateRule', duplicateRule('By_Code', `<duplicateRuleFilter>${nil}${item('within', 'x', 1)}</duplicateRuleFilter>`));
    const rules = schemaOf(root).objects.find((o) => o.name === 'Dupe__c')!.duplicateRules!;
    expect(rules.find((r) => r.name === 'Kept')).toMatchObject({ filter: [{ field: 'Name', operation: 'notEqual', value: 'skip' }, { field: 'Name', operation: 'equals', value: '' }] });
    expect(rules.find((r) => r.name === 'Kept')!.filtered).toBeUndefined();
    expect(rules.find((r) => r.name === 'Other')).toMatchObject({ filtered: true });
  });

  it('names objects, fields and rules as the org names them under a package namespace', () => {
    const objects = schemaOf(sourceFolder(), 'pkg').objects;
    expect(objects.find((o) => o.name === 'pkg__Rule__c')!.validationRules![1]).toEqual({
      name: 'pkg__Needs_Rate',
      formula: 'AND(ISBLANK(pkg__Rate__c), pkg__Parent__r.pkg__Locked__c)',
      message: 'Needs_Rate failed.',
      field: 'pkg__Kind__c',
    });
    const dupe = objects.find((o) => o.name === 'pkg__Dupe__c')!;
    expect(dupe.duplicateRules![0]).toMatchObject({ name: 'pkg__Block', matchRules: [{ object: 'pkg__Dupe__c', name: 'pkg__By_Code' }] });
    expect(dupe.matchingRules![0]).toMatchObject({ name: 'pkg__By_Code', items: [{ field: 'pkg__Code__c' }, { field: 'Name' }] });
  });
});

describe('workflow rules from source', () => {
  const rule = (name: string, body: string, active = true) => `<rules><fullName>${name}</fullName><active>${active}</active>${body}<triggerType>onCreateOrTriggeringUpdate</triggerType></rules>`;
  const equals = (field: string, value: string) => `<criteriaItems><field>Flow__c.${field}</field><operation>equals</operation><value>${value}</value></criteriaItems>`;

  it('reads the active rules of an object with their criteria and actions, and the field updates', () => {
    const root = tmp();
    const action = '<actions><name>Set_It</name><type>FieldUpdate</type></actions>';
    const update = '<fieldUpdates><fullName>Set_It</fullName><field>Note__c</field><literalValue>x</literalValue><operation>Literal</operation><reevaluateOnChange>true</reevaluateOnChange></fieldUpdates>';
    const workflow = `<Workflow ${xmlns}>${update}${rule('By_Code', action + equals('Code__c', 'WF') + equals('Kind__c', 'A') + '<booleanFilter>1 OR 2</booleanFilter>')}${rule('By_Formula', '<formula>Rate__c &gt; 1</formula>')}${rule('Off', equals('Code__c', 'z'), false)}</Workflow>`;
    put(root, 'force-app/main/default/workflows/Flow__c.workflow-meta.xml', workflow);
    const flow = schemaOf(root).objects.find((o) => o.name === 'Flow__c')!;
    expect(flow.workflowRules).toEqual([
      {
        name: 'By_Code',
        trigger: 'onCreateOrTriggeringUpdate',
        items: [
          { field: 'Flow__c.Code__c', operation: 'equals', value: 'WF' },
          { field: 'Flow__c.Kind__c', operation: 'equals', value: 'A' },
        ],
        filter: '1 OR 2',
        actions: [{ type: 'FieldUpdate', name: 'Set_It' }],
      },
      { name: 'By_Formula', trigger: 'onCreateOrTriggeringUpdate', formula: 'Rate__c > 1' },
    ]);
    expect(flow.workflowFieldUpdates).toEqual([{ name: 'Set_It', field: 'Note__c', operation: 'Literal', literal: 'x', reevaluate: true }]);
  });
});

describe('record-triggered flows from source', () => {
  const flow = (start: string, status = 'Active', processType = 'AutoLaunchedFlow') =>
    `<Flow ${xmlns}><label>L</label><processType>${processType}</processType><start>${start}</start><status>${status}</status></Flow>`;
  const start = (object: string, triggerType: string, recordTriggerType?: string) =>
    `<object>${object}</object>${recordTriggerType ? `<recordTriggerType>${recordTriggerType}</recordTriggerType>` : ''}<triggerType>${triggerType}</triggerType>`;

  it('names the active before-save and after-save flows of an object with the events they run on, and skips the rest', () => {
    const root = tmp();
    put(root, 'force-app/main/default/flows/Before_Create.flow-meta.xml', flow(start('Flow__c', 'RecordBeforeSave', 'Create')));
    put(root, 'force-app/main/default/flows/After_Both.flow-meta.xml', flow(start('Flow__c', 'RecordAfterSave', 'CreateAndUpdate')));
    put(root, 'force-app/main/default/flows/After_Delete.flow-meta.xml', flow(start('Flow__c', 'RecordAfterSave', 'Delete')));
    put(root, 'force-app/main/default/flows/Draft.flow-meta.xml', flow(start('Flow__c', 'RecordAfterSave', 'Update'), 'Draft'));
    put(root, 'force-app/main/default/flows/Screen.flow-meta.xml', flow('', 'Active', 'Flow'));
    put(root, 'force-app/main/default/flows/Scheduled.flow-meta.xml', flow(start('Flow__c', 'Scheduled')));
    const found = schemaOf(root).objects.find((o) => o.name === 'Flow__c')!;
    expect(found.recordFlows).toEqual([
      { name: 'After_Both', phase: 'after', on: ['insert', 'update'] },
      { name: 'After_Delete', phase: 'after', on: ['delete'] },
      { name: 'Before_Create', phase: 'before', on: ['insert'] },
    ]);
  });
});
