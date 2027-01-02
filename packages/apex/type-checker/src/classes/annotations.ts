// Checker: declarations — what may stand between an annotation's parentheses: the form of the list, its properties and their values (hunt annotation-properties).

import { NotImplementedError } from '@napex/apex-model';
import type * as A from '@napex/apex-parser';
import { formatStatic, type StaticType } from '../types/static-type.ts';
import { ANNOTATION_TABLES, type PropertyType } from './annotation-properties.ts';
import { namespaceOf, type UserClass } from './classes.ts';
import type { Declaration } from './modifiers.ts';
import type { ProjectNames } from './project-names.ts';

type Declared = Pick<Declaration, 'kind' | 'annotations' | 'nested' | 'owner'> & { field?: A.FieldDecl };

type Value = { kind: 'string' | 'boolean' | 'other'; text: string };

type Given = ReadonlyMap<string, Value>;

interface Checking {
  report(message: string, loc: A.Loc): void;
  gap(feature: string, loc: A.Loc): void;
  resolveRef(type: A.TypeRef, owner: UserClass): StaticType;
  table: { lookup(name: string, from: UserClass): UserClass | undefined };
  natives: { findClass(name: string): { constructors?: readonly unknown[] } | undefined };
  orgTypes?: { sobject(name: string): unknown };
  names?: ProjectNames;
}

interface Site {
  ck: Checking;
  cls: UserClass;
  declared: Declared;
  report: (message: string) => void;
}

const TYPE_KINDS = new Set(['classes', 'interfaces', 'enums']);
const NOT_ON_METHODS = new Set(['isparallel', 'critical', 'testfor']);
const METHODS_ONLY = new Set(['cacheable', 'continuation']);
const HOLDS_NO_METHOD = new Set(['fields', 'properties', 'parameters', 'constructors']);
const JSON_ACCESS_VALUES = new Set(['always', 'never', 'samenamespace', 'samepackage']);

const DEFAULT_VALUE_FORMS: Record<string, RegExp> = {
  String: /^/,
  Boolean: /^(true|false)$/i,
  Integer: /^[+-]?\d+$/,
  Long: /^[+-]?\d+l$/i,
  Decimal: /^[+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i,
  Double: /^[+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?d$/i,
};

const SLDS_ICON = /^slds:(standard|custom|action|utility|doctype):[^:]+$/;
const RESOURCE_ICON = /^resource:[^:]+:[^:]+$/;
const COMPONENT_NAME = /^(\w+)(?:[:.](\w+)|-([\w-]+))$/;
const TEST_TARGETS: Record<string, string> = { apexclass: 'class', apextrigger: 'trigger' };
const SECOND_TARGET = /\s.*:/;
const NAME = /^(?!(?:true|false|null)$)[a-z_]\w*$/i;

const readValue = (text: string): Value => {
  if (text.startsWith("'")) return { kind: 'string', text: text.slice(1, -1) };
  return { kind: /^(true|false)$/i.test(text) ? 'boolean' : 'other', text };
};

const isIcon = (text: string) => SLDS_ICON.test(text) || RESOURCE_ICON.test(text);

const isCapabilityType = (text: string) => {
  const [, after, ...more] = text.split('://');
  return !!after && !more.length;
};

const WHOLE_BITS: Record<string, number> = { Integer: 32, Long: 64 };

const fits = (text: string, bits: number) => {
  const digits = text.replace(/^[+]|l$/gi, '');
  return BigInt.asIntN(bits, BigInt(digits)) === BigInt(digits);
};

const is = (value: Value | undefined, word: string) => value?.text.toLowerCase() === word;

export function checkAnnotations(ck: Checking, cls: UserClass, declared: Declared, loc: A.Loc): void {
  const said = new Set<string>();
  const site: Site = {
    ck,
    cls,
    declared,
    report: (message) => {
      if (!said.has(message)) ck.report(message, loc);
      said.add(message);
    },
  };
  for (const annotation of declared.annotations ?? []) checkAnnotation(site, annotation);
  if (declared.kind === 'classes') for (const name of ['RestResource', 'JsonAccess']) requireProperties(site, name);
}

export function gapOnUncheckedList(d: A.ClassDecl): void {
  const members = [...d.constructors, ...d.methods];
  const declared = [d, ...d.fields, ...d.properties, ...members, ...members.flatMap((m) => m.params)];
  for (const annotation of declared.flatMap((of) => of.annotations ?? [])) {
    if (annotation.flaw) throw new NotImplementedError('an annotation list refused in the fake of a package class', annotation.loc);
  }
}

function requireProperties({ declared, report }: Site, name: string) {
  const annotation = declared.annotations?.find((a) => a.name.toLowerCase() === name.toLowerCase());
  if (!annotation || isUnreadable(annotation, declared)) return;
  const has = (property: string) => annotation.values.some((v) => v.name.toLowerCase() === property);
  if (name === 'RestResource' && !has('urlmapping')) report('Required property is missing: urlMapping');
  if (name === 'JsonAccess' && !has('serializable') && !has('deserializable')) report('At least one JSON serialization control parameter must be specified');
}

const isTopType = (declared: Declared) => TYPE_KINDS.has(declared.kind) && !declared.nested;

const isUnreadable = ({ flaw }: A.Annotation, declared: Declared): boolean => !!flaw && (flaw.at === 'separator' || !isTopType(declared));

function checkAnnotation(site: Site, annotation: A.Annotation) {
  const { declared, report } = site;
  const { flaw } = annotation;
  if (isUnreadable(annotation, declared)) {
    if (!isTopType(declared)) return refuseAsConstructor(site, annotation);
    if (flaw?.at === 'separator') return report(`Expecting ')' but was: '${flaw.found}'`);
  }
  if (flaw?.at === 'start') report(`Unexpected token '${flaw.token}'.`);
  if ((flaw?.at === 'name' || flaw?.at === 'value') && flaw.next) report(`Expecting '=' but was: '${flaw.next}'`);
  const given = new Map<string, Value>();
  const table = ANNOTATION_TABLES.get(annotation.name.toLowerCase());
  for (const { name, text } of annotation.values) {
    const value = readValue(text);
    if (value.kind === 'other') report(`Unexpected token '${value.text}'.`);
    if (!table) continue;
    const property = table.properties.get(name.toLowerCase());
    if (!property) report(`No such property, ${name}, defined on this annotation: ${table.annotation}`);
    else if (!takes(property.type, value)) report(`Invalid ${table.annotation === 'SuppressWarnings' ? property.name : 'value'} for property ${name} expected type ${typeName(property.type, value)}`);
    else {
      const refused = misplaced(site, table.annotation, name, property.name);
      if (refused) report(refused);
      else if (value.kind !== 'other') given.set(property.name.toLowerCase(), value);
    }
  }
  if (table) checkValues(site, table.annotation, annotation, given);
}

const takes = (type: PropertyType, value: Value) => (type === 'BOOLEAN' ? value.kind !== 'other' : value.kind === 'string');

const typeName = (type: PropertyType, value: Value) => (type === 'STRING' && value.kind === 'boolean' ? 'String' : type);

function refuseAsConstructor(site: Site, { name, values, flaw, followedBy }: A.Annotation) {
  const { ck, cls, report } = site;
  report(`Invalid constructor name: ${name}`);
  report("Unexpected token '@'.");
  if (flaw?.at === 'start') return flaw.token === '{' ? refuseArray(site, "Missing ')' at '{'") : report(`Extra ')', at '${flaw.token}'.`);
  if (flaw?.at === 'separator' && flaw.unnamed) return report(`Expecting ')' but was: ${values[0]!.text}`);
  const read = flaw?.at === 'name' ? flaw.next : '=';
  if (values.length > 1) report(`Duplicate variable: ${read}`);
  report(`Invalid character in identifier: ${read}`);
  report(`Unexpected token '${read}'.`);
  if (flaw?.at === 'value' && flaw.token === '{') refuseArray(site);
  else if (!(flaw?.at === 'value' && NAME.test(flaw.token))) report(`Unexpected token '${followedBy}'.`);
  const names = [...values.map((v) => v.name), ...(flaw?.at === 'name' ? [flaw.name] : [])];
  for (const type of names) if (!isBuildable(ck, cls, type)) report(`Invalid type: ${type}`);
}

function refuseArray({ report }: Site, ...also: string[]) {
  for (const message of ["Expecting '}' but was: ')'", "Missing ';' at '}'", ...also]) report(message);
}

const isBuildable = (ck: Checking, cls: UserClass, name: string) => !!(ck.table.lookup(name, cls) ?? ck.natives.findClass(name)?.constructors?.length ?? ck.orgTypes?.sobject(name));

function misplaced({ declared }: Site, annotation: string, written: string, property: string): string | undefined {
  const key = property.toLowerCase();
  const refused = (on: string) => `Annotation property, ${property} on ${annotation}, is not allowed on ${on}`;
  if (annotation === 'Future' && key === 'limits') return `No such property, ${written}, defined on this annotation: ${annotation}`;
  if (annotation === 'IsTest' && declared.kind === 'methods' && NOT_ON_METHODS.has(key)) return refused('methods');
  if (annotation === 'AuraEnabled' && HOLDS_NO_METHOD.has(declared.kind) && METHODS_ONLY.has(key)) return refused(declared.kind);
  return undefined;
}

function checkValues(site: Site, annotation: string, written: A.Annotation, given: Given) {
  const { declared, report } = site;
  const nameOf = (key: string) => written.values.find((v) => v.name.toLowerCase() === key)!.name;
  const unknown = (key: string) => report(`Annotation property, ${key} on ${annotation}, unknown value: ${given.get(key)!.text}`.trimEnd());
  const missing = (property: string) => report(`Required property is missing: ${property}`);
  const badFormat = (property: string) => report(`Annotation property, the format of ${property} on ${annotation} is invalid, please check if the ${property} has the correct formats`);
  const text = (key: string) => given.get(key)?.text;

  switch (annotation) {
    case 'JsonAccess':
      for (const key of given.keys()) if (!JSON_ACCESS_VALUES.has(given.get(key)!.text.toLowerCase())) unknown(key);
      return;
    case 'RestResource': {
      const url = text('urlmapping');
      if (url === '') report('Rest Resource url cannot be empty');
      else if (url !== undefined && !url.startsWith('/')) report("Rest Resource url must begin with a forward slash, '/'");
      else if (url !== undefined && /\*(?!\/|$)/.test(url)) report("Rest Resource url wildcard, '*', must be followed by a forward slash, '/', or be the last character");
      else if (url !== undefined && /(^|[^/])\*/.test(url)) report("Rest Resource url wildcard, '*', must be preceded by a forward slash, '/'");
      return;
    }
    case 'AuraEnabled': {
      const scope = text('scope');
      if (scope === undefined) return;
      if (scope.toLowerCase() !== 'global') return unknown('scope');
      if (declared.kind === 'methods' && !is(given.get('cacheable'), 'true')) report('Invalid combination of values for properties cacheable and scope on AuraEnabled');
      return;
    }
    case 'InvocableMethod': {
      for (const [key, property, isWellFormed] of [['iconname', 'iconName', isIcon], ['capabilitytype', 'capabilityType', isCapabilityType]] as const) {
        if (text(key) === '') missing(property);
        else if (text(key) !== undefined && !isWellFormed(text(key)!)) badFormat(property);
      }
      const editor = text('configurationeditor');
      if (editor !== undefined && !isComponent(site, editor, written.loc)) report(`Invalid value for property configurationEditor: ${editor} is not a valid Lightning Web Component name`);
      return;
    }
    case 'InvocableVariable': {
      if (text('placeholdertext') === '') report(`Specify a value for the ${nameOf('placeholdertext')} annotation property`);
      const value = text('defaultvalue');
      if (value === undefined) return;
      if (given.has('required') && !is(given.get('required'), 'false')) report('Invalid combination of values for properties required and defaultValue on InvocableVariable');
      return checkDefaultValue(site, value);
    }
    case 'IsTest':
      return checkTestProperties(site, given);
  }
}

function isComponent({ ck, cls }: Site, editor: string, loc: A.Loc): boolean {
  const [, prefix, exact, hyphened] = COMPONENT_NAME.exec(editor) ?? [];
  const name = exact ?? hyphened?.replaceAll('-', '');
  if (!prefix || !name) return false;
  if (prefix.toLowerCase() === 'lightning') {
    ck.gap('a configurationEditor of the namespace lightning', loc);
    return true;
  }
  if (prefix === 'C') return false;
  return !ck.names || ck.names.hasLightningComponent(prefix === 'c' ? namespaceOf(cls) : prefix, name);
}

function checkDefaultValue({ ck, cls, declared: { field }, report }: Site, value: string) {
  if (!field) return;
  const type = ck.resolveRef(field.type, cls);
  if (type.kind === 'unknown') return;
  const name = formatStatic(type);
  const form = DEFAULT_VALUE_FORMS[name];
  if (!form) report(`The defaultValue annotation property doesn't support the ${name} data type`);
  else if (value === '' && name !== 'String') report('Specify a value for the defaultValue annotation property');
  else if (!form.test(value) || (WHOLE_BITS[name] && !fits(value, WHOLE_BITS[name]))) report(`The data type of the value for the defaultValue annotation property doesn't match the data type of the '${field.name}' variable. Specify a value with a data type of ${name}`);
}

function checkTestProperties({ ck, cls, declared, report }: Site, given: Given) {
  const parallel = 'Test class annotated with @isTest(IsParallel=true)';
  if (declared.kind === 'classes' && is(given.get('isparallel'), 'true') && is(given.get('seealldata'), 'true')) report(`${parallel} cannot also be annotated with @isTest(SeeAllData=true)`);
  const ofOwner = declared.owner?.annotations.find((a) => a.name.toLowerCase() === 'istest')?.params.isparallel;
  if (declared.kind === 'methods' && ofOwner?.toLowerCase() === 'true' && is(given.get('seealldata'), 'true')) report(`${parallel} cannot have any methods annotated with @isTest(SeeAllData=true)`);

  const targets = given.get('testfor')?.text;
  if (targets === undefined || declared.nested) return;
  const problem = targets.trim() === '' ? 'Required property is missing: testFor' : firstOf(targets.split(','), (target) => targetProblem(ck, cls, target.trim()));
  if (problem) report(problem);
}

function firstOf<T, R>(items: readonly T[], answer: (item: T) => R | undefined): R | undefined {
  for (const item of items) {
    const found = answer(item);
    if (found !== undefined) return found;
  }
  return undefined;
}

function targetProblem(ck: Checking, cls: UserClass, target: string): string | undefined {
  if (!target) return undefined;
  const colon = target.indexOf(':');
  const kind = TEST_TARGETS[target.slice(0, Math.max(colon, 0)).toLowerCase()];
  if (!kind) return `Invalid prefix for property testFor. Specify ${target} in the format 'prefix:name, ...' where prefix is ApexClass: OR ApexTrigger:. Use commas to separate multiple type names in the same format.`;
  const name = target.slice(colon + 1);
  if (!name || SECOND_TARGET.test(name)) return `Invalid value for property testFor, expected Apex ${kind} name is missing or empty`;
  return isHeld(ck, cls, kind, name.replace(/\.+$/, '')) ? undefined : `Invalid value for property testFor expected Apex ${kind} ${name} not found`;
}

function isHeld({ table, names }: Checking, cls: UserClass, kind: string, name: string): boolean {
  const namespace = namespaceOf(cls) ?? names?.namespace;
  const bare = namespace && name.toLowerCase().startsWith(`${namespace.toLowerCase()}.`) ? name.slice(namespace.length + 1) : name;
  if (kind === 'class') return !!table.lookup(bare, cls) || (names ? names.hasPackageClass(name) : name.includes('.'));
  return !names || names.hasTrigger(bare) || (!!namespace && names.hasTrigger(`${namespace}.${bare}`));
}
