import { expect, it } from 'vitest';
import type { NativeClassDef, Registry, SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';
import { builtInClasses } from './index.ts';

const account: SObjectDescribe = { name: 'Account', keyPrefix: '001', label: 'Account', fields: [{ name: 'Id', type: 'id' }, { name: 'Name', type: 'string' }] };

const classes: [string, NativeClassDef][] = [];
const registry = { defineClass: (name: string, def: NativeClassDef) => void classes.push([name, def]), defineQueryEngine() {}, defineQueryLoop() {}, defineSearchEngine() {}, defineStatementHooks() {}, defineHeapLimit() {}, defineEmailRenderer() {} } satisfies Registry;
for (const classes of builtInClasses) classes.register(registry);

const samples: Record<string, string> = {
  string: `'a'`, integer: '1', long: '1L', decimal: '1.5', double: '1.5d', boolean: 'true', object: `'a'`, id: `'001000000000001AAA'`,
  date: 'Date.newInstance(2020, 1, 2)', datetime: 'Datetime.newInstance(2020, 1, 2)', time: 'Time.newInstance(1, 2, 3, 4)',
  blob: `Blob.valueOf('a')`, sobject: 'new Account()', type: 'String.class', pattern: `Pattern.compile('a')`, matcher: `Pattern.compile('a').matcher('a')`,
};

const receivers: Record<string, string> = {
  partition: `Cache.Org.getPartition('local.Sb')`, cursor: `Database.getCursor('SELECT Id FROM Account')`, paginationcursor: `Database.getPaginationCursor('SELECT Id FROM Account')`,
  zipreader: `new Compression.ZipReader(new Compression.ZipWriter().getArchive())`, uuid: 'UUID.randomUUID()', action: `Invocable.Action.createStandardAction('emailSimple')`,
  domain: `DomainParser.parse('https://a.my.salesforce.com')`, url: `new Url('https://a.example.com/b')`, jsongenerator: 'JSON.createGenerator(false)', jsonparser: `JSON.createParser('{}')`,
  describefieldresult: 'Account.Name.getDescribe()', sobjecttype: 'Account.SObjectType', sobjectfield: 'Account.Name', describesobjectresult: 'Account.SObjectType.getDescribe()',
  formulabuilder: 'Formula.builder()', version: 'new System.Version(1, 0)', standardcontroller: 'new ApexPages.StandardController(new Account())',
  standardsetcontroller: 'new ApexPages.StandardSetController(new List<Account>())', pagereference: `new PageReference('/a')`, xmlnode: `new Dom.Document().createRootElement('a', null, null)`,
  timezone: `TimeZone.getTimeZone('GMT')`, selectoption: `new SelectOption('a', 'b')`, picklistentry: `Account.Name.getDescribe()`,
};

function sample(type: string): string {
  const held = receivers[type.toLowerCase().replace(/^.*\./, '')];
  if (held) return held;
  const known = samples[type.toLowerCase()];
  if (known) return known;
  if (/^(List|Set)</i.test(type) || type.endsWith('[]')) return `new ${type.replace(/<.*/, '')}<${/<(.*)>/.exec(type)?.[1] ?? type.slice(0, -2)}>()`;
  if (/^Map</i.test(type)) return `new ${type}()`;
  if (/^(List|Set)$/i.test(type)) return `new ${type}<String>()`;
  if (/^Map$/i.test(type)) return 'new Map<String, String>()';
  const def = classes.find(([name]) => name.toLowerCase() === type.toLowerCase())?.[1];
  if (def?.enumValues) return `${type}.${def.enumValues[0]}`;
  return `new ${type}()`;
}

function calls(): string[] {
  const out: string[] = [];
  const each = (params: string[], build: (args: string[]) => string) => {
    for (let i = 0; i < params.length; i++) out.push(build(params.map((p, j) => (i === j ? `(${p}) null` : sample(p)))));
  };
  for (const [name, def] of classes.filter(([name]) => !name.startsWith('$'))) {
    for (const [method, sigs] of Object.entries(def.statics ?? {}).filter(([m]) => !m.startsWith('$'))) for (const s of [sigs].flat()) each(s.params, (a) => `${name}.${method}(${a.join(', ')});`);
    for (const [method, sigs] of Object.entries(def.instance ?? {})) for (const s of [sigs].flat()) each(s.params, (a) => `${name} r = ${sample(name)}; r.${method}(${a.join(', ')});`);
    for (const c of def.constructors ?? []) each(c.params, (a) => `new ${name}(${a.join(', ')});`);
  }
  return out;
}

it('no method of a native class ends a run with a JavaScript error for a null argument', () => {
  const runtime = orgRuntime({ objects: [account] });
  const broken: string[] = [];
  for (const body of calls()) {
    try {
      const result = runtime.runAnonymous(body, 'a.apex');
      if (/Napex bug|TypeError/.test(result.notImplemented ?? result.exception?.message ?? '')) broken.push(`${body} :: ${result.notImplemented ?? result.exception?.message}`);
    } catch (err) {
      broken.push(`${body} :: ${(err as Error).message}`);
    }
  }
  expect(broken).toEqual([]);
}, 120000);
