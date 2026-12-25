// The `@salesforce/*` modules, generated on request from the project's facts; one nothing answers reports a Gap when imported.

import type { Facts } from './facts.ts';
import { published } from './packages.ts';

const MORE_DIGITS = { diak: '𑥐𑥑𑥒𑥓𑥔𑥕𑥖𑥗𑥘𑥙', segment: '🯰🯱🯲🯳🯴🯵🯶🯷🯸🯹', tnsa: '𖫀𖫁𖫂𖫃𖫄𖫅𖫆𖫇𖫈𖫉' };
const RUNTIME = '/client/runtime.js';
const js = JSON.stringify;
const value = (v: unknown) => `export default ${v === undefined ? 'undefined' : js(v)};`;
const gap = (message: string, v?: unknown) => `import { gap } from '${RUNTIME}';\ngap(${js(message)});\n${value(v)}`;
const ofUser = (of: string, otherwise = 'undefined') => `const { user } = globalThis.__preview;\nexport default user ? ${of} : ${otherwise};`;

export function virtualModule(specifier: string, facts: Facts): string {
  const [, kind = '', ...rest] = specifier.split('/');
  const name = rest.join('/');
  const unanswered = () => gap(`${specifier} is not answered by the preview`);
  switch (kind) {
    case 'apex': {
      const dot = name.lastIndexOf('.');
      if (dot < 0) return `import { refreshApex, getSObjectValue } from '/client/apex.js';\nexport { refreshApex, getSObjectValue };`;
      return `import { apexMethod } from '/client/apex.js';\nexport default apexMethod(${js(name.slice(0, dot))}, ${js(name.slice(dot + 1))});`;
    }
    case 'apexContinuation':
      return `import { gapAdapter } from '/client/gap.js';\nexport default gapAdapter(${js(specifier)});`;
    case 'schema': {
      const dot = name.indexOf('.');
      return value(dot < 0 ? { objectApiName: name } : { objectApiName: name.slice(0, dot), fieldApiName: name.slice(dot + 1) });
    }
    case 'label': {
      const label = facts.label(name);
      if (label !== undefined) return value(label);
      return fromPackage(specifier) ?? gap(`the label ${name} is not in the project's source`, name);
    }
    case 'resourceUrl':
      return facts.resource(name) ? value(`/resource/${name}`) : gap(`the static resource ${name} is not in the project's source`, `/resource/${name}`);
    case 'user':
      if (name === 'Id') return ofUser('user.id', js(facts.userId));
      if (name === 'isGuest') return value(false);
      return unanswered();
    case 'customPermission':
      if (!facts.hasCustomPermission(name)) return gap(`the custom permission ${name} is not in the project's source`);
      return ofUser(`user.customPermissions.some((held) => held.toLowerCase() === ${js(name.replace(/^c__/, '').toLowerCase())}) || undefined`);
    case 'userPermission': {
      const message = `the user permission ${name}: only what the project's metadata grants is known`;
      return `import { gap } from '${RUNTIME}';\nconst { user, chosen } = globalThis.__preview;\nconst held = user?.userPermissions.includes(${js(name)});\nif (!held && !chosen) gap(${js(message)});\nexport default held || undefined;`;
    }
    case 'i18n':
      if (name === 'lang') return `const { user } = globalThis.__preview;\nexport default (user?.language ?? 'en_US').replace('_', '-');`;
      if (name === 'common.digits') return `${published(specifier)!.replace('export default', 'const known =')}\nexport default { ...known, ...${js(MORE_DIGITS)} };`;
      if (name === 'number.superscriptingExponentSign') return value(undefined);
      if (!(name in facts.i18n)) return fromPackage(specifier) ?? unanswered();
      if (facts.i18n.unrecorded && /^(dateTime|number)\.|^firstDayOfWeek$/.test(name)) return gap(`${specifier} of the locale ${facts.i18n.unrecorded} is not recorded`, facts.i18n[name]);
      return value(facts.i18n[name]);
    case 'client':
      if (name === 'formFactor') return `export default globalThis.__preview.formFactor;`;
      return fromPackage(specifier) ?? unanswered();
    case 'messageChannel':
      return value({ messageChannel: name });
    default:
      return fromPackage(specifier) ?? unanswered();
  }
}

function fromPackage(specifier: string): string | undefined {
  return published(specifier);
}
