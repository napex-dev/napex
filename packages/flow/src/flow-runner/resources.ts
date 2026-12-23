// Flow runner: the formulas and text templates a flow defines, as readers of their value (case dml/172).

import { childText, type FlowFormula, type FlowTextTemplate } from '@napex/mirror';
import { findField, findRelationship, sobjectOf, string, type ApexObject, type FieldDescribe, type FlowFormulaType, type SObjectDescribe } from '@napex/plugin-api';
import type { Build } from './compile.ts';
import { flowGap } from './gap.ts';
import { slotNamed, type Read } from './references.ts';

/** The merge fields `{!name}` of a formula or a text. */
const MERGE_FIELD = /\{!\s*([^}]*?)\s*\}/g;

/**
 * A formula's value over `$Record` (and `$Record__Prior` for PRIORVALUE and ISCHANGED). The formula engine reads the record's
 * fields; a formula that reads a variable or another resource raises its gap when read.
 */
export function compileFormula(b: Build, element: string, formula: FlowFormula): Read {
  const type = RESULT_TYPE[formula.dataType];
  const { lookups, readsRecord } = lookupsRead(b, formula);
  return (fr) => {
    const what = `flow ${fr.flow.def.name}.${element}, formula ${formula.name}`;
    if (lookups.length && type && fr.services) {
      const elements: Record<string, { object: SObjectDescribe; record?: ApexObject }> = {};
      for (const l of lookups) {
        const held = fr.slots[l.slot]!;
        if (held !== null && held.t !== 'Ref') throw flowGap(fr, element, `formula ${formula.name} reading ${l.name}, which holds more than one record`);
        const object = held ? sobjectOf(held.v)!.describe : fr.ctx.sobject(l.object);
        if (!object) throw flowGap(fr, element, `formula ${formula.name} reading ${l.name}, an object the schema does not list`);
        elements[l.name.toLowerCase()] = { object, ...(held && { record: held.v }) };
      }
      const own = fr.record && sobjectOf(fr.record)?.describe;
      const object = own ?? Object.values(elements)[0]!.object;
      return fr.services.evaluateFormula(fr.ctx, { object, expression: formula.expression, type, formulas: formulasOf(fr.flow.def.formulas), elements, ...(own && { record: fr.record! }), ...(fr.prior && { prior: fr.prior }), what });
    }
    // A formula that reads no record (`$Api`, a literal) needs none: any object stands in for the one it is evaluated over.
    const object = (fr.record && sobjectOf(fr.record)?.describe) || (readsRecord ? undefined : fr.ctx.sobject('Account'));
    if (!type || !object || !fr.services) throw flowGap(fr, element, `formula ${formula.name} ${!type ? `of data type ${formula.dataType}` : 'in a flow that runs for no record'}`);
    return fr.services.evaluateFormula(fr.ctx, { object, expression: formula.expression, type, formulas: formulasOf(fr.flow.def.formulas), ...(fr.record && { record: fr.record }), ...(fr.prior && { prior: fr.prior }), what: `flow ${fr.flow.def.name}.${element}, formula ${formula.name}` });
  };
}

/**
 * The Get Records elements a formula reads a field of (`{!Get_X.Id}`, also through the formulas it names), with the slot each stored its result in. The formula reads the record each found,
 * or blanks when it found none.
 */
function lookupsRead(b: Build, formula: FlowFormula): { lookups: { name: string; object: string; slot: number }[]; readsRecord: boolean } {
  const heads = new Set<string>();
  let readsRecord = false;
  const scan = (expression: string, seen: readonly string[]): void => {
    for (const m of expression.matchAll(MERGE_FIELD)) {
      const [head, ...path] = m[1]!.split('.');
      const lower = head!.toLowerCase();
      const other = path.length === 0 ? [...b.def.formulas.values()].find((f) => f.name.toLowerCase() === lower) : undefined;
      if (other) {
        if (!seen.includes(lower)) scan(other.expression, [...seen, lower]);
      } else if (lower.startsWith('$record')) readsRecord = true;
      else if (path.length && !lower.startsWith('$')) heads.add(lower);
    }
  };
  scan(formula.expression, [formula.name.toLowerCase()]);
  const lookups = [...heads].flatMap((lower) => {
    const el = [...b.def.elements.values()].find((e) => e.kind === 'recordLookups' && e.name.toLowerCase() === lower);
    const object = el && childText(el.node, 'object');
    const slot = el && slotNamed(b, lower);
    return el && object && slot !== undefined ? [{ name: el.name, object, slot }] : [];
  });
  return { lookups, readsRecord };
}

const FIELD_RESULT_TYPE: Record<string, FlowFormulaType> = { boolean: 'boolean', double: 'number', int: 'number', long: 'number', currency: 'number', percent: 'number', date: 'date', datetime: 'datetime' };

/**
 * A field of `$Record`'s parent (`$Record.Parent__r.Name`), read as a formula field reads it: the engine follows the lookup. The result type is the field's,
 * found by walking the schema along the path; a path the schema does not give raises its gap.
 */
export function compileRelationshipRead(element: string, path: string): Read {
  const parts = path.split('.').slice(1);
  // A polymorphic lookup names the object it is read as, `Owner:User`: the type must be one the lookup points to (case triggers/053); the formula engine reads that form itself.
  const expression = `{!${path}}`;
  return (fr) => {
    const object = fr.record && sobjectOf(fr.record)?.describe;
    if (!object || !fr.services) throw flowGap(fr, element, `a relationship of $Record (${path}) in a flow that runs for no record`);
    let at = object;
    let field: FieldDescribe | undefined;
    for (const [i, segment] of parts.entries()) {
      const [part = '', as] = segment.split(':');
      field = i < parts.length - 1 ? findRelationship(at, part) : findField(at, part);
      const targets = field?.referenceTo ?? [];
      const target = as === undefined ? (targets.length === 1 ? targets[0] : undefined) : targets.find((t) => t.toLowerCase() === as.toLowerCase());
      const next = i < parts.length - 1 && target ? fr.ctx.sobject(target) : undefined;
      if (!field || (i < parts.length - 1 && !next)) throw flowGap(fr, element, `a relationship of $Record (${path})`);
      if (next) at = next;
    }
    const type = FIELD_RESULT_TYPE[field!.type.toLowerCase()] ?? 'string';
    return fr.services.evaluateFormula(fr.ctx, { object, expression, type, record: fr.record!, what: `flow ${fr.flow.def.name}.${element}, ${path}` });
  };
}

/** The flow's formulas as the engine reads them: expression by lower-cased name. */
const formulasOf = (formulas: ReadonlyMap<string, FlowFormula>): Record<string, string> => Object.fromEntries([...formulas.values()].map((f) => [f.name.toLowerCase(), f.expression]));

const RESULT_TYPE: Record<string, FlowFormulaType> = { String: 'string', Boolean: 'boolean', Number: 'number', Currency: 'number', Date: 'date', DateTime: 'datetime' };

/** A number as the org writes it into a text: without the zeros its scale adds (case dml/172). */
const plain = (text: string): string => (text.includes('.') ? text.replace(/\.?0+$/, '') : text);

/** A text template's value: its text with each merge field replaced by the value read, a null as nothing. */
export function compileTemplate(b: Build, element: string, template: FlowTextTemplate, readRef: (b: Build, element: string, name: string) => Read): Read {
  const parts: (string | Read)[] = [];
  let at = 0;
  for (const m of template.text.matchAll(MERGE_FIELD)) {
    parts.push(template.text.slice(at, m.index));
    parts.push(readRef(b, element, m[1]!));
    at = m.index + m[0].length;
  }
  parts.push(template.text.slice(at));
  return (fr) =>
    string(
      parts
        .map((p) => {
          if (typeof p === 'string') return p;
          const v = p(fr);
          return v === null ? '' : v.t === 'Decimal' ? plain(v.v.toString()) : fr.ctx.toString(v);
        })
        .join(''),
    );
}
