import { describe, expect, it } from 'vitest';
import type { DuplicateRule, MatchingRule, SObjectDescribe, ValidationRule } from '@napex/plugin-api';
import { orgRuntime } from './org-runtime.ts';

// Synthetic describes; the conformance cases (dml/139, 142, 143, 145) check the checks against the org.
// These cover what a recording cannot: the gaps, and the save paths a script does not reach.
function widget(rules: { validationRules?: ValidationRule[]; duplicateRules?: DuplicateRule[]; matchingRules?: MatchingRule[] }): SObjectDescribe {
  return {
    name: 'Widget__c',
    keyPrefix: 'a01',
    fields: [
      { name: 'Id', type: 'id' },
      { name: 'Name', type: 'string', createable: true, updateable: true, nillable: true },
      { name: 'Code__c', type: 'string', createable: true, updateable: true, nillable: true, custom: true },
      { name: 'Size__c', type: 'double', createable: true, updateable: true, nillable: true, custom: true },
      { name: 'Key__c', type: 'string', createable: true, updateable: true, nillable: true, custom: true, unique: true, caseSensitive: true },
    ],
    ...rules,
  };
}

function runtime(d: SObjectDescribe, triggers: string[] = [], classes: string[] = []) {
  const rt = orgRuntime({ objects: [d] });
  for (const c of classes) rt.loadClass(c);
  triggers.forEach((t, i) => rt.loadTrigger(t, `T${i}.trigger`));
  return rt;
}
const messages = (r: { debug: { message: string }[] }) => r.debug.map((d) => d.message);
const tooBig: ValidationRule = { name: 'Too_Big', formula: 'Size__c > 10', message: 'Too big.', field: 'Size__c' };
const byCode = (method = 'Exact', blank = 'NullNotAllowed'): MatchingRule => ({ name: 'By_Code', items: [{ field: 'Code__c', method, blank }] });
const block = (extra: Partial<DuplicateRule> = {}): DuplicateRule => ({ name: 'Block', onInsert: 'Block', onUpdate: 'Block', alertText: 'Same code.', matchRules: [{ object: 'Widget__c', name: 'By_Code' }], ...extra });

describe('validation rules', () => {
  it('stop the save with a gap that names the rule when the formula engine cannot run it', () => {
    const rt = runtime(widget({ validationRules: [{ name: 'Odd', formula: 'NOSUCHFUNCTION(Size__c)', message: 'x' }] }));
    const r = rt.runAnonymous(`insert new Widget__c(Size__c = 1);\nSystem.debug('saved');`);
    expect(r.notImplemented).toMatch(/^not implemented: validation rule Widget__c\.Odd: .*NOSUCHFUNCTION/);
    expect(messages(r)).toEqual([]);
  });

  it('stop the save with a gap for a global the engine does not have', () => {
    const rt = runtime(widget({ validationRules: [{ name: 'By_Profile', formula: '$Profile.Name = "Guest"', message: 'x' }] }));
    expect(rt.runAnonymous(`insert new Widget__c();`).notImplemented).toMatch(/^not implemented: validation rule Widget__c\.By_Profile: \$Profile/);
  });

  it('see the values a before trigger set, in the trigger save path', () => {
    const rt = runtime(widget({ validationRules: [tooBig] }), [`trigger Shrink on Widget__c (before insert) { for (Widget__c w : Trigger.new) if (w.Name == 'shrink') w.Size__c = 1; }`]);
    const r = rt.runAnonymous(`
Database.SaveResult[] rs = Database.insert(new List<Widget__c>{ new Widget__c(Name = 'shrink', Size__c = 99), new Widget__c(Name = 'keep', Size__c = 99) }, false);
for (Database.SaveResult s : rs) System.debug(s.isSuccess() + ' ' + (s.isSuccess() ? '' : s.getErrors()[0].getStatusCode() + ' ' + s.getErrors()[0].getMessage() + ' ' + s.getErrors()[0].getFields()));
System.debug([SELECT COUNT() FROM Widget__c]);`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['true ', 'false FIELD_CUSTOM_VALIDATION_EXCEPTION Too big. (Size__c)', '1']);
  });

  it('run for a record a trigger saves, and for an upsert as the insert or update each row is', () => {
    const rules: ValidationRule[] = [{ name: 'New_Only_Small', formula: 'AND(ISNEW(), Size__c > 10)', message: 'New and big.' }, { name: 'No_Growth', formula: 'AND(NOT(ISNEW()), Size__c > PRIORVALUE(Size__c))', message: 'Grew.' }];
    const rt = runtime(widget({ validationRules: rules }));
    const r = rt.runAnonymous(`
Widget__c old = new Widget__c(Size__c = 5);
insert old;
old.Size__c = 50;
for (Database.UpsertResult u : Database.upsert(new List<Widget__c>{ old, new Widget__c(Size__c = 50), new Widget__c(Size__c = 2) }, false)) System.debug(u.isSuccess() + ' ' + (u.isSuccess() ? '' : u.getErrors()[0].getMessage()));`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['false Grew.', 'false New and big.', 'true ']);
  });

  it('fail a test method with the DmlException the org throws', () => {
    const rt = runtime(widget({ validationRules: [tooBig] }), [], [`@IsTest private class WTest { @IsTest static void big() { insert new Widget__c(Size__c = 11); } }`]);
    expect(rt.runTests('WTest').methods.map((m) => m.message)).toEqual(['System.DmlException: Insert failed. First exception on row 0; first error: FIELD_CUSTOM_VALIDATION_EXCEPTION, Too big.: [Size__c]']);
  });
});

describe('unique fields', () => {
  it('tell case apart for a case-sensitive field, and free the value of a deleted record', () => {
    const rt = runtime(widget({}));
    const r = rt.runAnonymous(`
Widget__c a = new Widget__c(Key__c = 'K');
insert a;
System.debug(Database.insert(new Widget__c(Key__c = 'k'), false).isSuccess());
System.debug(Database.insert(new Widget__c(Key__c = 'K'), false).isSuccess());
delete a;
System.debug(Database.insert(new Widget__c(Key__c = 'K'), false).isSuccess());`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['true', 'false', 'true']);
  });

  it('fail the later of two rows of one call in the trigger save path too, and save nothing when all or none', () => {
    const rt = runtime(widget({}), [`trigger Seen on Widget__c (after insert) { System.debug('after ' + Trigger.size); }`]);
    const r = rt.runAnonymous(`
Database.SaveResult[] rs = Database.insert(new List<Widget__c>{ new Widget__c(Key__c = 'A'), new Widget__c(Key__c = 'A'), new Widget__c(Key__c = 'B') }, false);
for (Database.SaveResult s : rs) System.debug(s.isSuccess() + ' ' + (s.isSuccess() ? '' : String.valueOf(s.getErrors()[0].getStatusCode())));
try { insert new List<Widget__c>{ new Widget__c(Key__c = 'C'), new Widget__c(Key__c = 'C') }; } catch (DmlException e) { System.debug(e.getDmlIndex(0) + ' ' + e.getDmlType(0)); }
System.debug([SELECT COUNT() FROM Widget__c]);`);
    expect(r.notImplemented).toBeNull();
    // A save attempt runs its after triggers on the rows it stored before it is rolled back (docs/explanation/design/saves.md).
    expect(messages(r)).toEqual(['after 2', 'after 2', 'true ', 'false DUPLICATE_VALUE', 'true ', 'after 1', '1 DUPLICATE_VALUE', '2']);
  });

  // Case dml/147 swaps without triggers; the trigger save path checks the rows in turn too.
  it('let two records swap values in one call in the trigger save path, and still refuse a value a later row keeps', () => {
    const rt = runtime(widget({}), [`trigger Seen on Widget__c (before update) { }`]);
    const r = rt.runAnonymous(`
Widget__c x = new Widget__c(Key__c = 'A');
Widget__c y = new Widget__c(Key__c = 'B');
insert new List<Widget__c>{ x, y };
x.Key__c = 'B';
y.Key__c = 'A';
for (Database.SaveResult s : Database.update(new List<Widget__c>{ x, y }, false)) System.debug('swap ' + s.isSuccess());
x.Key__c = 'A';
y.Key__c = 'A';
for (Database.SaveResult s : Database.update(new List<Widget__c>{ x, y }, false)) System.debug('kept ' + s.isSuccess());
for (Widget__c w : [SELECT Key__c FROM Widget__c ORDER BY Key__c]) System.debug(w.Key__c);`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['swap true', 'swap true', 'kept false', 'kept true', 'A', 'B']);
  });
});

describe('unique fields in a call whose later row is refused', () => {
  it('stop with a gap when the refused row was to give up the value an earlier row took', () => {
    const rt = runtime(widget({ validationRules: [tooBig] }));
    const r = rt.runAnonymous(`
Widget__c x = new Widget__c(Key__c = 'A');
Widget__c y = new Widget__c(Key__c = 'B');
insert new List<Widget__c>{ x, y };
x.Key__c = 'B';
y.Key__c = 'C';
y.Size__c = 99;
Database.update(new List<Widget__c>{ x, y }, false);`);
    expect(r.notImplemented).toMatch(/a refused row whose unique value an earlier row of the call took/);
  });
});

describe('number fields', () => {
  const sized = (): SObjectDescribe => {
    const d = widget({});
    return { ...d, fields: d.fields.map((f) => (f.name === 'Size__c' ? { ...f, scale: 2, precision: 18 } : f)) };
  };
  const script = `
Widget__c w = new Widget__c(Size__c = 5);
insert w;
System.debug('in memory ' + w.Size__c + ' stored ' + [SELECT Size__c FROM Widget__c WHERE Id = :w.Id].Size__c);
w.Size__c = 7.5;
update w;
System.debug('stored ' + [SELECT Size__c FROM Widget__c WHERE Id = :w.Id].Size__c);
w.Size__c = 1.125;
update w;
System.debug('stored ' + [SELECT Size__c FROM Widget__c WHERE Id = :w.Id].Size__c);`;

  it('are stored with the decimal places of the field, and a value with more places is left as it is', () => {
    const r = runtime(sized()).runAnonymous(script);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['in memory 5 stored 5.00', 'stored 7.50', 'stored 1.125']);
  });

  it('have those places in a trigger\'s records too', () => {
    const rt = runtime(sized(), [`trigger Seen on Widget__c (before insert, after update) { for (Widget__c w : Trigger.new) System.debug('trigger ' + w.Size__c + (Trigger.isUpdate ? ' was ' + Trigger.oldMap.get(w.Id).Size__c : '')); }`]);
    const r = rt.runAnonymous(script);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['trigger 5.00', 'in memory 5 stored 5.00', 'trigger 7.50 was 5.00', 'stored 7.50', 'trigger 1.125 was 7.50', 'stored 1.125']);
  });
});

describe('duplicate rules', () => {
  const two = `insert new Widget__c(Code__c = 'X');\nSystem.debug(Database.insert(new Widget__c(Code__c = 'x'), false).isSuccess());`;

  it('stop the save with a gap that names the rule and the matching method that is not built', () => {
    const rt = runtime(widget({ duplicateRules: [block()], matchingRules: [byCode('FirstName')] }));
    expect(rt.runAnonymous(two).notImplemented).toMatch(/^not implemented: duplicate rule Widget__c\.Block: the fuzzy matching method FirstName on Code__c in the matching rule By_Code/);
  });

  it('stop the save with a gap for a matching rule that is not in source, an action that is not recorded, and conditions', () => {
    const gapOf = (d: SObjectDescribe) => runtime(d).runAnonymous(two).notImplemented;
    expect(gapOf(widget({ duplicateRules: [block({ matchRules: [{ object: 'Widget__c', name: 'Standard_Rule' }] })] }))).toMatch(/duplicate rule Widget__c\.Block: the matching rule Standard_Rule, which is not in the source folders/);
    expect(gapOf(widget({ duplicateRules: [block({ onInsert: 'Merge' })], matchingRules: [byCode()] }))).toMatch(/duplicate rule Widget__c\.Block: the action Merge on a duplicate/);
    expect(gapOf(widget({ duplicateRules: [block({ filtered: true })], matchingRules: [byCode()] }))).toMatch(/duplicate rule Widget__c\.Block: conditions on which records it checks/);
  });

  it('save a record with no other record to compare with, whatever the rule is', () => {
    const rt = runtime(widget({ duplicateRules: [block({ filtered: true, matchRules: [{ object: 'Widget__c', name: 'Standard_Rule' }] })] }));
    const r = rt.runAnonymous(`System.debug(Database.insert(new Widget__c(Code__c = 'X'), false).isSuccess());`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['true']);
  });

  it('combine the items of a matching rule by its filter logic, and match two blanks only where the item allows it', () => {
    const rule: MatchingRule = { name: 'By_Code', filterLogic: '1 OR (2 AND 3)', items: [{ field: 'Code__c', method: 'Exact', blank: 'NullNotAllowed' }, { field: 'Name', method: 'Exact', blank: 'NullNotAllowed' }, { field: 'Size__c', method: 'Exact', blank: 'NullAllowed' }] };
    const rt = runtime(widget({ duplicateRules: [block()], matchingRules: [rule] }));
    const r = rt.runAnonymous(`
insert new Widget__c(Name = 'n', Code__c = 'X');
System.debug('same code ' + Database.insert(new Widget__c(Name = 'other', Code__c = 'x'), false).isSuccess());
System.debug('same name, both sizes blank ' + Database.insert(new Widget__c(Name = 'N', Code__c = 'Y'), false).isSuccess());
System.debug('same name, one size ' + Database.insert(new Widget__c(Name = 'n', Code__c = 'Z', Size__c = 1), false).isSuccess());
System.debug('nothing alike ' + Database.insert(new Widget__c(Name = 'm'), false).isSuccess());`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['same code false', 'same name, both sizes blank false', 'same name, one size true', 'nothing alike true']);
  });

  // The org refuses to deploy it ("Filter logic for matching rules cannot use the NOT operator"), so no recording says what it would mean.
  it('stop the save with a gap for a matching rule whose filter logic has NOT', () => {
    const rule: MatchingRule = { name: 'By_Code', filterLogic: '1 AND NOT 2', items: [{ field: 'Code__c', method: 'Exact', blank: 'NullNotAllowed' }, { field: 'Name', method: 'Exact', blank: 'NullNotAllowed' }] };
    const rt = runtime(widget({ duplicateRules: [block()], matchingRules: [rule] }));
    expect(rt.runAnonymous(two).notImplemented).toMatch(/^not implemented: duplicate rule Widget__c\.Block: NOT in the filter logic of the matching rule By_Code/);
  });

  // Case dml/149 records allowSave on a call of its own. These are the edges of how long the options last.
  describe('with DuplicateRuleHeader.allowSave', () => {
    const alerting = () => widget({ duplicateRules: [block({ onInsert: 'Allow', onUpdate: 'Allow', operationsOnInsert: ['Alert'], operationsOnUpdate: ['Alert'] })], matchingRules: [byCode()] });
    const allow = `Database.DMLOptions allow = new Database.DMLOptions();\nallow.DuplicateRuleHeader.allowSave = true;`;

    it('save a duplicate an alerting rule finds, for that call only', () => {
      const r = runtime(alerting()).runAnonymous(`${allow}
insert new Widget__c(Code__c = 'X');
System.debug('without ' + Database.insert(new Widget__c(Code__c = 'x'), false).isSuccess());
System.debug('with ' + Database.insert(new Widget__c(Code__c = 'x'), allow).isSuccess());
System.debug('the next call ' + Database.insert(new Widget__c(Code__c = 'x'), false).isSuccess());
Database.DMLOptions refuse = new Database.DMLOptions();
refuse.DuplicateRuleHeader.allowSave = false;
System.debug('set to false ' + Database.insert(new Widget__c(Code__c = 'x'), refuse).isSuccess());`);
      expect(r.notImplemented).toBeNull();
      expect(messages(r)).toEqual(['without false', 'with true', 'the next call false', 'set to false false']);
    });

    it('not pass the options on to the DML a trigger of the call makes', () => {
      const copy = `trigger Copy on Widget__c (after insert) { if (Trigger.new[0].Name == 'copy me') System.debug('copy ' + Database.insert(new Widget__c(Code__c = Trigger.new[0].Code__c), false).isSuccess()); }`;
      const r = runtime(alerting(), [copy]).runAnonymous(`${allow}
System.debug('outer ' + Database.insert(new Widget__c(Name = 'copy me', Code__c = 'X'), allow).isSuccess());
System.debug([SELECT COUNT() FROM Widget__c]);`);
      expect(r.notImplemented).toBeNull();
      expect(messages(r)).toEqual(['copy false', 'outer true', '1']);
    });
  });
});
