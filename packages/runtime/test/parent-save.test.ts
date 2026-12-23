import { describe, expect, it } from 'vitest';
import type { SObjectDescribe, ValidationRule } from '@napex/plugin-api';
import { orgRuntime } from './org-runtime.ts';

// Synthetic describes; the conformance cases dml/150-154 check the parent save against the org, always with triggers on
// every object. These cover what those recordings do not reach: objects without triggers, a child with no parent,
// what is left behind after a refusal, and undelete of several records.
const tooHeavy: ValidationRule = { name: 'Too_Heavy', formula: 'Total__c > 100', message: 'Too heavy.' };

const box = (validationRules: ValidationRule[] = [tooHeavy]): SObjectDescribe => ({
  name: 'Box__c',
  keyPrefix: 'a02',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Name', type: 'string', createable: true, updateable: true, nillable: true },
    { name: 'Total__c', type: 'double', scale: 2, precision: 18, nillable: true, calculated: true, custom: true, rollup: { op: 'sum', child: 'Item__c', field: 'Box__c', summarized: 'Amount__c' } },
    { name: 'Items__c', type: 'double', scale: 0, precision: 18, nillable: true, calculated: true, custom: true, rollup: { op: 'count', child: 'Item__c', field: 'Box__c' } },
  ],
  validationRules,
});

const item: SObjectDescribe = {
  name: 'Item__c',
  keyPrefix: 'a03',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Name', type: 'string', createable: true, updateable: true, nillable: true },
    { name: 'Box__c', type: 'reference', createable: true, updateable: true, nillable: true, custom: true, referenceTo: ['Box__c'], relationshipName: 'Box__r' },
    { name: 'Amount__c', type: 'double', scale: 2, precision: 18, createable: true, updateable: true, nillable: true, custom: true },
    { name: 'Key__c', type: 'string', createable: true, updateable: true, nillable: true, custom: true, unique: true },
  ],
};

function runtime(triggers: string[] = [], parent = box()) {
  const rt = orgRuntime({ objects: [parent, item] });
  triggers.forEach((t, i) => rt.loadTrigger(t, `T${i}.trigger`));
  return rt;
}
const messages = (r: { debug: { message: string }[] }) => r.debug.map((d) => d.message);
const boxTrace = `trigger BoxTrace on Box__c (before insert, after insert, before update, after update) {
  for (Box__c b : Trigger.new) System.debug('BOX ' + Trigger.operationType + ' ' + b.Name + ' ' + (Trigger.isUpdate ? String.valueOf(Trigger.oldMap.get(b.Id).Total__c) : '-') + '>' + b.Total__c + ' items ' + b.Items__c);
}`;
const setup = `
Box__c a = new Box__c(Name = 'A');
Box__c b = new Box__c(Name = 'B');
insert new List<Box__c>{ a, b };`;
const totals = `for (Box__c x : [SELECT Name, Total__c, Items__c FROM Box__c ORDER BY Name]) System.debug(x.Name + ' ' + x.Total__c + ' ' + x.Items__c);`;

describe('the parent save', () => {
  it('runs the parent\'s rules for a child without triggers, and fails only the rows of the parent that is refused', () => {
    const r = runtime().runAnonymous(`${setup}
List<Database.SaveResult> rs = Database.insert(new List<Item__c>{ new Item__c(Box__c = a.Id, Amount__c = 60), new Item__c(Box__c = b.Id, Amount__c = 5), new Item__c(Box__c = a.Id, Amount__c = 70) }, false);
for (Database.SaveResult s : rs) System.debug(s.isSuccess() + ' ' + (s.isSuccess() ? '' : s.getErrors()[0].getStatusCode() + ' ' + s.getErrors()[0].getMessage()));
${totals}`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['false FIELD_CUSTOM_VALIDATION_EXCEPTION Too heavy.', 'true ', 'false FIELD_CUSTOM_VALIDATION_EXCEPTION Too heavy.', 'A 0.00 0', 'B 5.00 1']);
  });

  it('saves nothing and leaves the records without an Id when an all-or-none DML is refused by a parent', () => {
    const r = runtime().runAnonymous(`${setup}
Item__c fits = new Item__c(Box__c = b.Id, Amount__c = 5);
Item__c breaks = new Item__c(Box__c = a.Id, Amount__c = 500);
try { insert new List<Item__c>{ fits, breaks }; } catch (DmlException e) { System.debug(e.getDmlIndex(0) + ' ' + e.getDmlMessage(0)); }
System.debug(fits.Id == null);
System.debug([SELECT COUNT() FROM Item__c]);
${totals}`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['1 Too heavy.', 'true', '0', 'A 0.00 0', 'B 0.00 0']);
  });

  it('reads a refused parent\'s roll-ups from its children again once the save has ended', () => {
    const r = runtime().runAnonymous(`${setup}
insert new Item__c(Box__c = a.Id, Amount__c = 90);
System.debug(Database.insert(new List<Item__c>{ new Item__c(Box__c = a.Id, Amount__c = 20), new Item__c(Box__c = b.Id, Amount__c = 1) }, false)[0].isSuccess());
insert new Item__c(Box__c = a.Id, Amount__c = 4);
${totals}`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['false', 'A 94.00 2', 'B 1.00 1']);
  });

  it('saves no parent for a child that has none, or for an update of a field no roll-up reads', () => {
    const r = runtime([boxTrace], box([])).runAnonymous(`${setup}
System.debug('--- no parent');
Item__c loose = new Item__c(Amount__c = 3);
insert loose;
System.debug('--- to a parent');
loose.Box__c = a.Id;
update loose;
System.debug('--- name only');
loose.Name = 'renamed';
update loose;
System.debug('--- to the other parent');
loose.Box__c = b.Id;
update loose;
System.debug('--- to no parent');
loose.Box__c = null;
update loose;`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual([
      'BOX BEFORE_INSERT A ->0.00 items 0',
      'BOX BEFORE_INSERT B ->0.00 items 0',
      'BOX AFTER_INSERT A ->0.00 items 0',
      'BOX AFTER_INSERT B ->0.00 items 0',
      '--- no parent',
      '--- to a parent',
      'BOX BEFORE_UPDATE A 0.00>3.00 items 1',
      'BOX AFTER_UPDATE A 0.00>3.00 items 1',
      '--- name only',
      '--- to the other parent',
      'BOX BEFORE_UPDATE A 3.00>0.00 items 0',
      'BOX BEFORE_UPDATE B 0.00>3.00 items 1',
      'BOX AFTER_UPDATE A 3.00>0.00 items 0',
      'BOX AFTER_UPDATE B 0.00>3.00 items 1',
      '--- to no parent',
      'BOX BEFORE_UPDATE B 3.00>0.00 items 0',
      'BOX AFTER_UPDATE B 3.00>0.00 items 0',
    ]);
  });

  it('shows a parent\'s triggers its roll-ups when the parent itself is updated, and does not store them', () => {
    const r = runtime([boxTrace], box([])).runAnonymous(`
Box__c a = new Box__c(Name = 'A');
insert a;
insert new Item__c(Box__c = a.Id, Amount__c = 8);
a.Name = 'A2';
update a;
delete [SELECT Id FROM Item__c];
System.debug([SELECT Total__c FROM Box__c].Total__c);`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual([
      'BOX BEFORE_INSERT A ->0.00 items 0',
      'BOX AFTER_INSERT A ->0.00 items 0',
      'BOX BEFORE_UPDATE A 0.00>8.00 items 1',
      'BOX AFTER_UPDATE A 0.00>8.00 items 1',
      'BOX BEFORE_UPDATE A2 8.00>8.00 items 1',
      'BOX AFTER_UPDATE A2 8.00>8.00 items 1',
      'BOX BEFORE_UPDATE A2 8.00>0.00 items 0',
      'BOX AFTER_UPDATE A2 8.00>0.00 items 0',
      '0.00',
    ]);
  });
});

// An undelete saves the parents of all its rows together, as an insert does: a parent that is refused fails every child row that touches it.
describe('undelete', () => {
  it('leaves a refused record in the recycle bin and brings the others back, when not all or none', () => {
    const r = runtime().runAnonymous(`${setup}
Item__c taken = new Item__c(Box__c = b.Id, Amount__c = 1, Key__c = 'K');
Item__c heavy = new Item__c(Box__c = a.Id, Amount__c = 80);
Item__c light = new Item__c(Box__c = a.Id, Amount__c = 2);
insert new List<Item__c>{ taken, heavy, light };
delete new List<Item__c>{ taken, heavy, light };
insert new Item__c(Box__c = b.Id, Key__c = 'k');
insert new Item__c(Box__c = a.Id, Amount__c = 30);
for (Database.UndeleteResult u : Database.undelete(new List<Item__c>{ taken, heavy, light }, false)) System.debug(u.isSuccess() + ' ' + (u.isSuccess() ? '' : u.getErrors()[0].getStatusCode() + ' ' + u.getErrors()[0].getMessage().replaceAll('a03[0-9A-Za-z]{15}', '<id>')));
System.debug([SELECT COUNT() FROM Item__c]);
${totals}`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['false DUPLICATE_VALUE duplicate value found: Key__c duplicates value on record with id: <id>', 'false FIELD_CUSTOM_VALIDATION_EXCEPTION Too heavy.', 'false FIELD_CUSTOM_VALIDATION_EXCEPTION Too heavy.', '2', 'A 30.00 1', 'B 0.00 1']);
  });

  it('brings nothing back when all or none and one record is refused', () => {
    const r = runtime().runAnonymous(`${setup}
Item__c light = new Item__c(Box__c = a.Id, Amount__c = 2);
Item__c heavy = new Item__c(Box__c = a.Id, Amount__c = 80);
insert new List<Item__c>{ light, heavy };
delete new List<Item__c>{ light, heavy };
insert new Item__c(Box__c = a.Id, Amount__c = 30);
try { undelete new List<Item__c>{ light, heavy }; } catch (DmlException e) { System.debug(e.getDmlIndex(0) + ' ' + e.getDmlType(0) + ' ' + e.getDmlMessage(0)); }
${totals}`);
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['0 FIELD_CUSTOM_VALIDATION_EXCEPTION Too heavy.', 'A 30.00 1', 'B 0.00 0']);
  });
});
