// Checker: declarations — which modifiers and annotations each kind of declaration takes, read one at a time in the order written (cases compile/290, 295).

import type * as A from '@napex/apex-parser';

type Kind = 'classes' | 'interfaces' | 'enums' | 'constants' | 'methods' | 'fields' | 'properties' | 'constructors' | 'parameters' | 'locals';

export interface Declaration {
  kind: Kind;
  modifiers?: readonly string[];
  annotations?: readonly A.Annotation[];
  nested?: boolean;
  owner?: { modifiers: readonly string[]; annotations: readonly A.Annotation[] };
  top?: { modifiers: readonly string[] };
  apiVersion?: number;
  constants?: number;
}

const WRITTEN: Record<string, string> = { withsharing: 'withSharing', withoutsharing: 'withoutSharing', inheritedsharing: 'inheritedSharing', testmethod: 'testMethod', webservice: 'webService', testvisible: 'TestVisible', istest: 'IsTest' };

const KNOWN_ANNOTATIONS = new Set(['testvisible', 'istest']);

const SCOPES = ['public', 'private', 'protected', 'global'];

const SHARING = ['withsharing', 'withoutsharing', 'inheritedsharing'];

const VISIBLE = ['public', 'protected', 'global', 'webservice'];

const REFUSED: Record<Kind, ReadonlySet<string>> = {
  classes: new Set(['protected', 'override', 'static', 'transient', 'testmethod', 'webservice']),
  interfaces: new Set(['protected', 'abstract', 'override', 'static', 'final', 'transient', ...SHARING, 'testmethod', 'webservice', 'istest']),
  enums: new Set(['protected', 'virtual', 'abstract', 'override', 'static', 'final', 'transient', ...SHARING, 'testmethod', 'webservice', 'istest']),
  constants: new Set(['protected', 'virtual', 'abstract', 'override', ...SHARING, 'testmethod', 'istest']),
  methods: new Set(['transient', ...SHARING]),
  fields: new Set(['virtual', 'abstract', 'override', ...SHARING, 'testmethod', 'istest']),
  properties: new Set(['virtual', 'abstract', 'override', ...SHARING, 'testmethod', 'istest']),
  constructors: new Set(['virtual', 'abstract', 'override', 'static', 'final', 'transient', ...SHARING, 'testmethod', 'webservice', 'istest']),
  parameters: new Set(['public', 'private', 'protected', 'global', 'virtual', 'abstract', 'override', 'static', 'transient', ...SHARING, 'testmethod', 'webservice', 'testvisible', 'istest']),
  locals: new Set(['public', 'private', 'protected', 'global', 'virtual', 'abstract', 'override', 'static', ...SHARING, 'testmethod', 'webservice', 'istest']),
};

const REFUSED_AFTER_ERRORS: Partial<Record<Kind, string>> = { interfaces: 'transient', enums: 'transient' };

const CONFLICTS: Record<string, readonly string[]> = {
  static: ['virtual', 'abstract', 'override'],
  virtual: ['static'],
  abstract: ['static'],
  override: ['static'],
  ...Object.fromEntries(SHARING.map((name) => [name, SHARING.filter((other) => other !== name)])),
};

const SCOPE_REQUIRED_SINCE = 65;
const TEST_METHOD_NEEDS_ISTEST_SINCE = 28;

const written = (name: string) => WRITTEN[name] ?? name;

const has = (of: { modifiers: readonly string[] }, ...names: string[]) => names.some((n) => of.modifiers.includes(n));

const isTest = (annotations: readonly A.Annotation[]) => annotations.some((a) => a.name.toLowerCase() === 'istest');

export function modifierProblems(d: Declaration): { message: string; ofTop?: true }[] {
  if (d.kind !== 'enums') return problemsOf(d);
  const ofOneConstant = problemsOf({ ...d, kind: 'constants' });
  return [...Array.from({ length: d.constants ?? 1 }, () => ofOneConstant).flat(), ...problemsOf(d)];
}

function problemsOf(d: Declaration): { message: string; ofTop?: true }[] {
  const keywords = d.modifiers ?? [];
  const annotations = (d.annotations ?? []).map((a) => a.name.toLowerCase()).filter((a) => KNOWN_ANNOTATIONS.has(a));
  const all = [...keywords, ...annotations];
  const found: { message: string; ofTop?: true }[] = [];
  let failed = false;
  const report = (message: string, ofTop?: true) => {
    found.push({ message, ...(ofTop && { ofTop }) });
    failed = true;
  };

  const once = [...new Set(all)];
  for (const [i, name] of all.entries()) if (all.indexOf(name) !== i) for (const twice of name === 'webservice' ? [name, 'global'] : [name]) report(`Duplicate modifier: ${written(twice)}`);
  if (d.kind === 'enums') for (const name of ['static', 'final']) if (all.filter((m) => m === name).length === 1) found.push({ message: `Duplicate modifier: ${name}` });

  const seen: string[] = [];
  let scope: string | undefined;
  const addScope = (name: string) => {
    if (name === 'protected') return;
    if (scope === name) found.push({ message: `Duplicate modifier: ${name}` });
    else if (scope) found.push({ message: 'Declarations can only have one scope' });
    failed ||= scope === name;
    scope ??= name;
  };

  const method = d.kind === 'methods';
  const stored = d.kind === 'fields' || d.kind === 'properties';
  const type = d.kind === 'interfaces' || d.kind === 'enums';
  const ownerAllows = (...names: string[]) => !!d.owner && has(d.owner, ...names);
  const global = (what: string) => {
    if (d.kind === 'classes' || d.kind === 'interfaces' || d.kind === 'enums') {
      if (d.nested && d.top && !has(d.top, 'global')) report(`Enclosing type for global ${d.kind} in apex classes must be declared as global`, true);
      return;
    }
    if (d.owner && !has(d.owner, 'global')) report(`Defining type for ${what} ${d.kind} must be declared as global`);
    if (d.top && !has(d.top, 'global')) report(`Enclosing type for ${what} ${d.kind} in apex classes must be declared as global`, true);
  };
  const defining = (what: string, as: string, holds: boolean) => {
    if (!holds) report(`Defining type for ${what} methods must be declared as ${as}`);
  };
  const needsStatic = (what: string) => {
    if (!all.includes('static')) found.push({ message: `${what} methods must be declared as static` });
  };
  const needsScope = (what: string) => {
    if ((d.apiVersion ?? SCOPE_REQUIRED_SINCE) >= SCOPE_REQUIRED_SINCE && !keywords.some((m) => VISIBLE.includes(m))) report(`${what} methods require at least one of the following global, public, protected`);
  };

  const conflictOf = (name: string) => seen.find((earlier) => CONFLICTS[name]?.includes(earlier) && (method || stored || (earlier === 'virtual' || SHARING.includes(earlier))));

  const validate = (name: string) => {
    const conflict = conflictOf(name);
    if (conflict) return report(`${written(conflict)} ${d.kind} cannot be ${written(name)}`);
    switch (name) {
      case 'protected':
        if (all.includes('static')) report(`protected ${d.kind} cannot be static`);
        if ((method || d.kind === 'constructors') && !ownerAllows('virtual', 'abstract') && !all.includes('override')) report('New protected methods cannot be defined in non-virtual classes');
        return;
      case 'global':
        if (!all.includes('webservice')) global('global');
        return;
      case 'abstract':
        if (all.includes('virtual')) report('abstract are by default virtual');
        if (!method) return;
        defining('abstract', 'abstract', ownerAllows('abstract'));
        return needsScope('abstract');
      case 'static':
        return d.nested && (method || stored) ? report(`static can only be used on ${d.kind} of a top level type`) : undefined;
      case 'override':
        return method ? needsScope('override') : undefined;
      case 'final':
        return method || d.kind === 'classes' ? report(`${d.kind} are by default final`) : undefined;
      case 'testmethod': {
        if (!method) return;
        const before = found.length;
        needsStatic('testMethod');
        if (annotations.includes('istest')) found.push({ message: 'testMethod are by default IsTest' });
        failed ||= found.length > before;
        return (d.apiVersion ?? TEST_METHOD_NEEDS_ISTEST_SINCE) >= TEST_METHOD_NEEDS_ISTEST_SINCE && defining('testMethod', 'IsTest', isTest(d.owner?.annotations ?? []));
      }
      case 'webservice': {
        const before = found.length;
        if (method) needsStatic('webService');
        failed ||= found.length > before;
        return global('webService');
      }
      case 'istest': {
        if (d.kind === 'classes') {
          if (d.nested) return report('IsTest can only be used on a top level type');
          const extendable = keywords.find((m) => m === 'virtual' || m === 'abstract');
          return extendable ? report(`IsTest classes cannot be ${extendable}`) : undefined;
        }
        if (!method) return;
        const before = found.length;
        needsStatic('IsTest');
        failed ||= found.length > before;
        return defining('IsTest', 'IsTest', isTest(d.owner?.annotations ?? []));
      }
    }
  };

  for (const name of once) {
    const refused = REFUSED[d.kind].has(name) && !(name === 'transient' && type && d.nested);
    if (refused && !(failed && REFUSED_AFTER_ERRORS[d.kind] === name)) {
      const conflict = !failed && !method && d.kind !== 'constructors' && conflictOf(name);
      if (conflict) report(`${conflict} ${d.kind} cannot be ${name}`);
      if (d.kind === 'constants') {
        if (name !== 'protected') report(`${written(name)} is not allowed on fields`);
        else if (!failed) report('protected is not allowed in enums');
      } else report(`${written(name)} is not allowed on ${d.kind}`);
    }
    if (SCOPES.includes(name) && (!refused || d.kind === 'parameters')) addScope(name);
    const twice = name === 'webservice' && seen.includes('global');
    if (twice) report('Duplicate modifier: global');
    if (!refused && !failed && d.kind !== 'constants') validate(name);
    if (name === 'global' && d.kind === 'constants' && d.nested && d.top && !has(d.top, 'global')) report('Enclosing type for global fields in apex classes must be declared as global', true);
    seen.push(name);
    if (d.kind === 'constants' && (name === 'static' || name === 'final')) failed = true;
    if (name === 'webservice' && !twice) {
      const refusesGlobal = REFUSED[d.kind].has('global');
      if (refusesGlobal && !once.includes('global')) report(`global is not allowed on ${d.kind}`);
      if (!refusesGlobal || d.kind === 'parameters') addScope('global');
    }
  }
  return found;
}
