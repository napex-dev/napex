// What the save checks read beside the row they check: the schema, the records there and a few facts of the run, and how a save fills them.

import type { FieldDescribe, SObjectDescribe, SourceLoc, Value, ValidationRule } from '@napex/apex-model';
import { evaluate, fieldValue, fieldsSource, storedSource } from '../../formulas/index.ts';
import { runningUserId, type HeldStore, type StoredFields } from '../../records/index.ts';
import type { SaveHost } from '../save-host.ts';
import type { CheckedOrg, SaveCheck } from './checked.ts';

const formulas = new WeakMap<ValidationRule, FieldDescribe>();

function formulaOf(rule: ValidationRule): FieldDescribe {
  let f = formulas.get(rule);
  if (!f) formulas.set(rule, (f = { name: rule.name, type: 'boolean', formula: rule.formula, formulaTreatBlanksAs: 'BlankAsBlank' }));
  return f;
}

class HostOrg implements CheckedOrg {
  private readonly host: SaveHost;
  private readonly store: HeldStore;
  readonly records: CheckedOrg['records'];

  constructor(host: SaveHost, store: HeldStore) {
    this.host = host;
    this.store = store;
    this.records = store.records;
  }
  get loc(): SourceLoc {
    return this.host.loc;
  }
  sobject(name: string): SObjectDescribe | undefined {
    return this.host.sobject(name);
  }
  orgHolds(id: string): boolean {
    return this.host.orgHolds(id);
  }
  userId(): string {
    return runningUserId(this.host.run);
  }
  hidesFields(): boolean {
    return this.host.hidesFields();
  }
  runningTest(): boolean {
    return this.host.runningTest();
  }
  textOf(value: Value): string {
    return this.host.textOf(value);
  }
  read(describe: SObjectDescribe, fields: StoredFields, field: FieldDescribe): Value {
    return fieldValue(this.host.formulas, fieldsSource(this.host.formulas, describe, fields), field, 0);
  }
  validationFailures({ describe, insert, fields, prior }: SaveCheck): (rule: ValidationRule) => boolean {
    let filled = fields;
    if (insert) {
      filled = new Map([...fields].map(([k, slot]) => [k, { ...slot }]));
      this.store.records.fillDefaults(describe, filled, this.userId());
    }
    const { formulas: host } = this.host;
    const record = fieldsSource(host, describe, filled);
    const before = prior ? storedSource(host, prior) : record;
    return (rule) => {
      const failed = evaluate(host, record, formulaOf(rule), 0, { prior: before, isNew: insert, what: `validation rule ${describe.name}.${rule.name}` });
      return failed?.t === 'Boolean' && failed.v;
    };
  }
}

export const checkedOrg = (host: SaveHost, store: HeldStore): CheckedOrg => new HostOrg(host, store);
