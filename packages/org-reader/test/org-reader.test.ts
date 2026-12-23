import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Mirror } from '@napex/mirror';
import { fromDescribe, installedNamespaces, mirrorFromOrg, writeOrgFolder, type Describe, type Particle, type Rest } from '@napex/org-reader';

const tmp = () => mkdtempSync(join(tmpdir(), 'napex-org-reader-'));

const widget: Describe = {
  name: 'Widget__c',
  label: 'Widget',
  labelPlural: 'Widgets',
  keyPrefix: 'a01',
  custom: true,
  queryable: true,
  createable: true,
  updateable: true,
  deletable: true,
  fields: [
    { name: 'Id', label: 'Record ID', type: 'id', length: 18, digits: 0, precision: 0, scale: 0, nillable: false, defaultedOnCreate: true, idLookup: true, referenceTo: [], relationshipName: null, picklistValues: [] },
    {
      name: 'Size__c', label: 'Size', type: 'picklist', length: 255, precision: 0, nillable: true, createable: true, updateable: true, custom: true, referenceTo: [], relationshipName: null, restrictedPicklist: true,
      picklistValues: [
        { value: 'S', label: 'Small', active: true, defaultValue: true, validFor: null },
        { value: 'XL', label: 'Extra large', active: false, defaultValue: false, validFor: null },
      ],
    },
    { name: 'Price__c', label: 'Price', type: 'currency', length: 0, precision: 16, scale: 2, digits: 0, nillable: true, createable: true, updateable: true, custom: true, referenceTo: [], defaultValue: null, picklistValues: [] },
    { name: 'Active__c', label: 'Active', type: 'boolean', length: 0, nillable: false, createable: true, updateable: true, defaultedOnCreate: true, custom: true, defaultValue: false, referenceTo: [], picklistValues: [] },
    { name: 'Account__c', label: 'Account', type: 'reference', length: 18, nillable: false, createable: true, custom: true, referenceTo: ['Account'], relationshipName: 'Account__r', cascadeDelete: true, picklistValues: [] },
  ],
  childRelationships: [{ childSObject: 'Part__c', field: 'Widget__c', relationshipName: 'Parts__r', cascadeDelete: true, restrictedDelete: false }],
  recordTypeInfos: [
    { developerName: 'Master', name: 'Master', recordTypeId: '012000000000000AAA', active: true, master: true, defaultRecordTypeMapping: false },
    { developerName: 'Big', name: 'Big widget', recordTypeId: '0125g000000AbcdAAA', active: true, master: false, defaultRecordTypeMapping: true },
  ],
};

describe('fromDescribe', () => {
  it('keeps what the runtime needs and drops false, null and meaningless sizes', () => {
    const o = fromDescribe(widget);
    expect(o).toMatchObject({ name: 'Widget__c', keyPrefix: 'a01', custom: true, queryable: true });
    expect(o.fields[0]).toEqual({ name: 'Id', label: 'Record ID', type: 'id', defaultedOnCreate: true, idLookup: true });
    expect(o.fields[1]).toEqual({
      name: 'Size__c', label: 'Size', type: 'picklist', length: 255, nillable: true, createable: true, updateable: true, custom: true, restrictedPicklist: true,
      picklist: [{ value: 'S', label: 'Small', active: true, default: true }, { value: 'XL', label: 'Extra large' }],
    });
    expect(o.fields[2]).toMatchObject({ type: 'currency', precision: 16, scale: 2 });
    expect(o.fields[2]).not.toHaveProperty('length');
    expect(o.fields[3]).not.toHaveProperty('defaultValue');
    expect(o.fields[4]).toMatchObject({ referenceTo: ['Account'], relationshipName: 'Account__r', cascadeDelete: true });
    expect(o.childRelationships).toEqual([{ childSObject: 'Part__c', field: 'Widget__c', relationshipName: 'Parts__r', cascadeDelete: true }]);
    expect(o.recordTypes).toEqual([
      { developerName: 'Master', name: 'Master', id: '012000000000000AAA', active: true, master: true },
      { developerName: 'Big', name: 'Big widget', id: '0125g000000AbcdAAA', active: true, default: true },
    ]);
  });
});

describe('the org folder', () => {
  const mirror = (): Mirror => ({
    from: { org: 'dev', apiVersion: '68.0' },
    complete: true,
    objects: [fromDescribe(widget), fromDescribe({ ...widget, name: 'Account', keyPrefix: '001', custom: false, fields: [] })],
    customMetadata: new Map([['Setting__mdt', [{ DeveloperName: 'Default', MasterLabel: 'Default', Limit__c: 5 }]]]),
    records: new Map([['User', [{ Id: '0055g00000AAAAAAAA', Username: 'builder@example.com' }]]]),
    orgDomain: 'acme.my.salesforce.com',
    runningUser: '0055g00000AAAAAAAA',
  });
  const json = (dir: string, rel: string) => JSON.parse(readFileSync(join(dir, rel), 'utf8'));

  it('writes one file per object, custom metadata type and setup object, and the org', () => {
    const dir = join(tmp(), 'org');
    writeOrgFolder(dir, mirror());
    expect(json(dir, 'objects/Widget__c.json')).toMatchObject({ name: 'Widget__c', keyPrefix: 'a01' });
    expect(json(dir, 'objects/Account.json')).toMatchObject({ name: 'Account' });
    expect(json(dir, 'customMetadata/Setting__mdt.json')).toEqual([{ DeveloperName: 'Default', MasterLabel: 'Default', Limit__c: 5 }]);
    expect(json(dir, 'records/User.json')).toHaveLength(1);
    expect(json(dir, 'org.json')).toEqual({ orgDomain: 'acme.my.salesforce.com', runningUser: '0055g00000AAAAAAAA' });
  });

  it('removes what is gone when read again', () => {
    const dir = join(tmp(), 'org');
    writeOrgFolder(dir, mirror());
    writeOrgFolder(dir, { ...mirror(), objects: [fromDescribe(widget)], customMetadata: new Map(), records: undefined });
    expect(existsSync(join(dir, 'objects', 'Account.json'))).toBe(false);
    expect(existsSync(join(dir, 'customMetadata'))).toBe(false);
    expect(existsSync(join(dir, 'records'))).toBe(false);
  });

  it('refuses a folder that holds something else', () => {
    const dir = tmp();
    writeFileSync(join(dir, 'notes.txt'), 'mine');
    expect(() => writeOrgFolder(dir, mirror())).toThrow('is not empty and holds no org.json');
  });
});

describe('mirrorFromOrg', () => {
  /** A fake REST API over describes, keyed by object name. */
  function fakeOrg(describes: Describe[], records: Record<string, Record<string, unknown>[]> = {}, particles: Particle[] = describes.flatMap(particlesFor), particlePage = Infinity) {
    const calls: string[] = [];
    const rest: Rest = async (path, body) => {
      calls.push(path);
      if (path === '/sobjects') return { sobjects: describes.map((d) => ({ name: d.name })) };
      if (path === '/chatter/users/me') return { id: '005000000000001AAA' };
      if (path === '/tooling/completions?type=apex') return { publicDeclarations: { System: { String: {}, Assert: {} }, Messaging: { SingleEmailMessage: {} } } };
      if (path.startsWith('/tooling/query?q=') && decodeURIComponent(path).includes('FROM EntityParticle')) {
        const names = [...decodeURIComponent(path).matchAll(/'(\w+)'/g)].map((m) => m[1]);
        const rows = particles.filter((p) => names.includes(p.EntityDefinition.QualifiedApiName));
        // EntityParticle has no queryMore: a query over one page says so with done: false.
        if (rows.length > particlePage) throw new Error('EntityParticle does not support queryMore(), use LIMIT to restrict the results to a single batch');
        return { done: true, records: rows };
      }
      // An org without validation rules.
      if (path.startsWith('/tooling/query?q=') && decodeURIComponent(path).includes('FROM ValidationRule')) return { done: true, records: [] };
      if (path.startsWith('/tooling/query?q=')) {
        return { done: true, records: [{ attributes: {}, NamespacePrefix: null, Name: 'Invoices' }, { attributes: {}, NamespacePrefix: 'Nebula', Name: 'Logger' }] };
      }
      if (path === '/composite/batch') {
        const reqs = (body as { batchRequests: { url: string }[] }).batchRequests;
        return {
          results: reqs.map((r) => {
            const name = r.url.split('/')[2];
            const d = describes.find((x) => x.name === name);
            return d ? { statusCode: 200, result: d } : { statusCode: 404, result: [{ message: 'not found' }] };
          }),
        };
      }
      const q = /^\/query\?q=(.*)$/.exec(path);
      if (q) {
        const soql = decodeURIComponent(q[1]!);
        const type = /FROM (\w+)/.exec(soql)![1]!;
        const rows = (records[type] ?? []).map((r) => ({ attributes: { type }, ...r }));
        return { done: false, nextRecordsUrl: `/services/data/v68.0/query/01g-${type}`, records: rows.slice(0, 1) };
      }
      const next = /^\/query\/01g-(\w+)$/.exec(path);
      if (next) return { done: true, records: (records[next[1]!] ?? []).slice(1).map((r) => ({ attributes: {}, ...r })) };
      throw new Error(`unexpected ${path}`);
    };
    return { rest, calls };
  }

  const mdt: Describe = {
    name: 'Setting__mdt', label: 'Setting', keyPrefix: 'm00', custom: true, queryable: true,
    fields: [
      { name: 'Id', label: 'Id', type: 'id' },
      { name: 'DeveloperName', label: 'Name', type: 'string' },
      { name: 'Limit__c', label: 'Limit', type: 'double' },
    ],
  };

  it('describes every object in batches of 25 and reads custom metadata records across pages', async () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ ...widget, name: `W${i}__c` }));
    const { rest, calls } = fakeOrg([...many, mdt], { Setting__mdt: [{ Id: 'm001', DeveloperName: 'A', Limit__c: 1 }, { Id: 'm002', DeveloperName: 'B', Limit__c: 2 }] });
    const events: string[] = [];
    const m = await mirrorFromOrg('dev', '68.0', rest, { progress: (e) => events.push(`${e.step} ${e.done}/${e.total}`) });
    expect(m.from).toEqual({ org: 'dev', apiVersion: '68.0' });
    expect(m.complete).toBe(true);
    expect(m.objects).toHaveLength(31);
    expect(calls.filter((c) => c === '/composite/batch')).toHaveLength(2);
    expect(calls).toContain(`/query?q=${encodeURIComponent('SELECT Id, DeveloperName, Limit__c FROM Setting__mdt ORDER BY DeveloperName')}`);
    expect(m.customMetadata.get('Setting__mdt')).toEqual([{ Id: 'm001', DeveloperName: 'A', Limit__c: 1 }, { Id: 'm002', DeveloperName: 'B', Limit__c: 2 }]);
    expect(events).toContain('objects 31/31');
    expect(events).toContain('customMetadata 1/1');
    expect(m.apexTypes).toEqual({ platform: { Messaging: ['SingleEmailMessage'], System: ['Assert', 'String'] }, classes: ['Invoices', 'Nebula.Logger'] });
  });

  it('adds the fields only EntityParticle lists as hidden, and takes a field as writeable if either source says so', async () => {
    const shown: Describe = { ...widget, fields: [{ name: 'Id', label: 'Id', type: 'id' }, { name: 'Size__c', label: 'Size', type: 'double' }] };
    const ps: Particle[] = [
      particle('Widget__c', { QualifiedApiName: 'Id', DataType: 'id' }),
      particle('Widget__c', { QualifiedApiName: 'Size__c', DataType: 'double', IsCreatable: true, IsUpdatable: true }),
      particle('Widget__c', { QualifiedApiName: 'Secret__c', Label: 'Secret', DataType: 'integer', Digits: 9, IsCreatable: true, IsUpdatable: true, IsNillable: true }),
    ];
    const { rest } = fakeOrg([shown], {}, ps);
    const m = await mirrorFromOrg('dev', '68.0', rest);
    const fields = m.objects[0]!.fields;
    expect(fields.find((f) => f.name === 'Size__c')).toMatchObject({ createable: true, updateable: true });
    expect(fields.find((f) => f.name === 'Size__c')!.hidden).toBeUndefined();
    expect(fields.find((f) => f.name === 'Secret__c')).toEqual({ name: 'Secret__c', label: 'Secret', type: 'int', digits: 9, nillable: true, createable: true, updateable: true, hidden: true });
    expect(m.objects[0]!.partial).toBeUndefined();
  });

  it('splits a chunk of objects whose fields do not fit one page', async () => {
    const two = [widget, { ...widget, name: 'Gadget__c' }];
    const { rest, calls } = fakeOrg(two, {}, two.flatMap(particlesFor), widget.fields.length);
    const m = await mirrorFromOrg('dev', '68.0', rest);
    expect(m.skipped).toEqual([]);
    expect(m.objects.every((o) => !o.partial && o.fields.length === widget.fields.length)).toBe(true);
    expect(calls.filter((c) => decodeURIComponent(c).includes('FROM EntityParticle'))).toHaveLength(3);
  });

  it('marks an object partial when EntityParticle has no rows for it, or cannot be read; the mirror stays complete', async () => {
    const none = await mirrorFromOrg('dev', '68.0', fakeOrg([widget], {}, []).rest);
    expect(none.objects[0]!.partial).toBe(true);
    expect(none.skipped).toEqual([]);
    const { rest } = fakeOrg([widget]);
    const m = await mirrorFromOrg('dev', '68.0', async (path, body) => {
      if (decodeURIComponent(path).includes('FROM EntityParticle')) throw new Error('INVALID_TYPE');
      return rest(path, body);
    });
    expect(m.objects[0]!.partial).toBe(true);
    expect(m.complete).toBe(true);
    expect(m.skipped).toEqual(['fields of Widget__c: INVALID_TYPE']);
  });

  it('skips Apex type names it cannot read, and stays complete', async () => {
    const { rest } = fakeOrg([widget]);
    const broken: Rest = async (path, body) => {
      if (path.startsWith('/tooling/completions')) throw new Error('NOT_FOUND');
      return rest(path, body);
    };
    const m = await mirrorFromOrg('dev', '68.0', broken);
    expect(m.complete).toBe(true);
    expect(m.apexTypes).toBeUndefined();
    expect(m.skipped).toEqual(['Apex type names: NOT_FOUND']);
  });

  it('skips an object it cannot describe, and is then incomplete', async () => {
    const { rest } = fakeOrg([widget]);
    const broken: Rest = async (path, body) => (path === '/sobjects' ? { sobjects: [{ name: 'Widget__c' }, { name: 'Gone__c' }] } : rest(path, body));
    const m = await mirrorFromOrg('dev', '68.0', broken);
    expect(m.objects.map((o) => o.name)).toEqual(['Widget__c']);
    expect(m.complete).toBe(false);
    expect(m.skipped).toEqual(['Gone__c: not found']);
  });

  it('reads how each custom formula field treats blanks from the Tooling API, fetching only formula fields', async () => {
    const formula = (name: string, f: string) => ({ name, label: name, type: 'currency', calculated: true, calculatedFormula: f, custom: true, referenceTo: [], picklistValues: [] });
    const withFormulas: Describe = { ...widget, fields: [...widget.fields, formula('Total__c', 'Price__c * 2'), formula('Net__c', 'Price__c'), formula('Gross__c', 'Price__c')] };
    const account: Describe = { name: 'Account', label: 'Account', keyPrefix: '001', custom: false, queryable: true, fields: [{ name: 'Id', label: 'Id', type: 'id' }, formula('Score__c', '1')] };
    // Widget__Share shares Widget__c's stem; the custom object is Widget__c.
    const share: Describe = { name: 'Widget__Share', label: 'Share', keyPrefix: null, custom: false, queryable: true, fields: [{ name: 'Id', label: 'Id', type: 'id' }] };
    const { rest } = fakeOrg([withFormulas, account, share]);
    const fetched: string[] = [];
    const queries: string[] = [];
    const m = await mirrorFromOrg('dev', '68.0', async (path, body) => {
      const soql = decodeURIComponent(path);
      if (soql.includes('FROM Custom')) queries.push(soql);
      if (soql.includes('FROM CustomObject')) return { done: true, records: [{ attributes: {}, Id: '01I000000000001AAA', DeveloperName: 'Widget', NamespacePrefix: null }] };
      if (soql.includes('FROM CustomField')) {
        return {
          done: true,
          records: [
            { attributes: {}, Id: '00N1', DeveloperName: 'Total', NamespacePrefix: null, TableEnumOrId: '01I000000000001AAA' },
            { attributes: {}, Id: '00N2', DeveloperName: 'Net', NamespacePrefix: null, TableEnumOrId: '01I000000000001AAA' },
            { attributes: {}, Id: '00N3', DeveloperName: 'Gross', NamespacePrefix: null, TableEnumOrId: '01I000000000001AAA' },
            { attributes: {}, Id: '00N4', DeveloperName: 'Score', NamespacePrefix: null, TableEnumOrId: 'Account' },
            { attributes: {}, Id: '00N5', DeveloperName: 'Size', NamespacePrefix: null, TableEnumOrId: '01I000000000001AAA' },
          ],
        };
      }
      if (path === '/tooling/composite/batch') {
        const reqs = (body as { batchRequests: { url: string }[] }).batchRequests;
        const meta: Record<string, [string, string | null]> = { '00N1': ['Widget__c.Total__c', 'BlankAsBlank'], '00N2': ['Widget__c.Net__c', 'BlankAsZero'], '00N3': ['Widget__c.Gross__c', null], '00N4': ['Account.Score__c', 'BlankAsZero'] };
        return {
          results: reqs.map((r) => {
            const id = r.url.split('/').pop()!;
            fetched.push(id);
            const [FullName, formulaTreatBlanksAs] = meta[id]!;
            return { statusCode: 200, result: { FullName, Metadata: { formulaTreatBlanksAs } } };
          }),
        };
      }
      return rest(path, body);
    });
    expect(m.skipped).toEqual([]);
    expect(fetched.sort()).toEqual(['00N1', '00N2', '00N3', '00N4']);
    // Only the custom fields of objects with formulas are listed.
    expect(queries.find((q) => q.includes('FROM CustomField'))).toContain("WHERE TableEnumOrId IN ('account', '01I000000000001AAA')");
    const field = (o: string, f: string) => m.objects.find((x) => x.name === o)!.fields.find((x) => x.name === f)!;
    expect(field('Widget__c', 'Total__c').formulaTreatBlanksAs).toBe('BlankAsBlank');
    expect(field('Widget__c', 'Net__c').formulaTreatBlanksAs).toBe('BlankAsZero');
    // The org reports BlankAsBlank as null.
    expect(field('Widget__c', 'Gross__c').formulaTreatBlanksAs).toBe('BlankAsBlank');
    expect(field('Account', 'Score__c').formulaTreatBlanksAs).toBe('BlankAsZero');
  });

  it('gives a formula the org reports against Activity its setting on Task, Event and the activity views (OpenActivity and ActivityHistory)', async () => {
    const formula = { name: 'OwnerName__c', label: 'OwnerName', type: 'string', calculated: true, calculatedFormula: 'Owner.Name', custom: true, referenceTo: [], picklistValues: [] };
    const activity = (name: string): Describe => ({ name, label: name, keyPrefix: null, custom: false, queryable: true, fields: [{ name: 'Id', label: 'Id', type: 'id' }, formula] });
    const { rest } = fakeOrg([activity('Task'), activity('Event'), activity('OpenActivity'), activity('ActivityHistory')]);
    const queries: string[] = [];
    const m = await mirrorFromOrg('dev', '68.0', async (path, body) => {
      const soql = decodeURIComponent(path);
      if (soql.includes('FROM CustomField')) {
        queries.push(soql);
        return { done: true, records: [{ attributes: {}, Id: '00NX', DeveloperName: 'OwnerName', NamespacePrefix: null, TableEnumOrId: 'Activity' }] };
      }
      if (path === '/tooling/composite/batch') {
        const reqs = (body as { batchRequests: { url: string }[] }).batchRequests;
        return { results: reqs.map(() => ({ statusCode: 200, result: { FullName: 'Activity.OwnerName__c', Metadata: { formulaTreatBlanksAs: 'BlankAsZero' } } })) };
      }
      return rest(path, body);
    });
    expect(queries[0]).toContain("'activity'");
    expect(m.skipped).toEqual([]);
    for (const o of ['Task', 'Event', 'OpenActivity', 'ActivityHistory']) {
      expect(m.objects.find((x) => x.name === o)!.fields.find((x) => x.name === 'OwnerName__c')!.formulaTreatBlanksAs).toBe('BlankAsZero');
    }
  });

  it('fetches the formula fields of objects that share a stem, Rule__c and Rule__mdt, and names fields whose setting stays unknown', async () => {
    const formula = (name: string) => ({ name, label: name, type: 'double', calculated: true, calculatedFormula: '1', custom: true, referenceTo: [], picklistValues: [] });
    const rule: Describe = { ...widget, name: 'Rule__c', fields: [{ name: 'Id', label: 'Id', type: 'id' }, formula('A__c')] };
    const ruleMdt: Describe = { ...widget, name: 'Rule__mdt', keyPrefix: 'm01', fields: [{ name: 'Id', label: 'Id', type: 'id' }, formula('B__c'), formula('Lost__c')] };
    const { rest } = fakeOrg([rule, ruleMdt]);
    const m = await mirrorFromOrg('dev', '68.0', async (path, body) => {
      const soql = decodeURIComponent(path);
      if (soql.includes('FROM CustomObject')) {
        return { done: true, records: [{ attributes: {}, Id: '01I00000000000CAAA', DeveloperName: 'Rule', NamespacePrefix: null }, { attributes: {}, Id: '01I00000000000MAAA', DeveloperName: 'Rule', NamespacePrefix: null }] };
      }
      if (soql.includes('FROM CustomField')) {
        return {
          done: true,
          records: [
            { attributes: {}, Id: '00NA', DeveloperName: 'A', NamespacePrefix: null, TableEnumOrId: '01I00000000000CAAA' },
            { attributes: {}, Id: '00NB', DeveloperName: 'B', NamespacePrefix: null, TableEnumOrId: '01I00000000000MAAA' },
          ],
        };
      }
      if (path === '/tooling/composite/batch') {
        const meta: Record<string, string> = { '00NA': 'Rule__c.A__c', '00NB': 'Rule__mdt.B__c' };
        const reqs = (body as { batchRequests: { url: string }[] }).batchRequests;
        return { results: reqs.map((r) => ({ statusCode: 200, result: { FullName: meta[r.url.split('/').pop()!], Metadata: { formulaTreatBlanksAs: 'BlankAsZero' } } })) };
      }
      return rest(path, body);
    });
    const field = (o: string, f: string) => m.objects.find((x) => x.name === o)!.fields.find((x) => x.name === f)!;
    expect(field('Rule__c', 'A__c').formulaTreatBlanksAs).toBe('BlankAsZero');
    expect(field('Rule__mdt', 'B__c').formulaTreatBlanksAs).toBe('BlankAsZero');
    expect(field('Rule__mdt', 'Lost__c')).not.toHaveProperty('formulaTreatBlanksAs');
    expect(m.complete).toBe(true);
    expect(m.skipped).toEqual(['formula settings: unknown for 1 field(s), read as BlankAsBlank: Rule__mdt.Lost__c']);
  });

  it('keeps formulas without their blank setting when the Tooling API cannot read them, and stays complete', async () => {
    const withFormula: Describe = { ...widget, fields: [...widget.fields, { name: 'Total__c', label: 'Total', type: 'currency', calculated: true, calculatedFormula: 'Price__c * 2', custom: true, referenceTo: [], picklistValues: [] }] };
    const { rest } = fakeOrg([withFormula]);
    const m = await mirrorFromOrg('dev', '68.0', async (path, body) => {
      if (decodeURIComponent(path).includes('FROM CustomObject')) throw new Error('INSUFFICIENT_ACCESS');
      return rest(path, body);
    });
    expect(m.complete).toBe(true);
    expect(m.skipped).toEqual(['formula settings: INSUFFICIENT_ACCESS']);
    expect(m.objects[0]!.fields.find((f) => f.name === 'Total__c')).not.toHaveProperty('formulaTreatBlanksAs');
  });

  it('reads the definition of each roll-up summary field from its metadata, and names a batch it cannot read', async () => {
    const rollup = (name: string, type = 'double') => ({ name, label: name, type, calculated: true, calculatedFormula: null, custom: true, referenceTo: [], picklistValues: [] });
    const parent: Describe = { ...widget, name: 'Parent__c', fields: [{ name: 'Id', label: 'Id', type: 'id' }, rollup('Total__c'), rollup('Open__c'), rollup('Last__c', 'date')] };
    const change: Describe = { ...widget, name: 'Parent__ChangeEvent', fields: [{ name: 'Id', label: 'Id', type: 'id' }, rollup('Total__c')] };
    const { rest } = fakeOrg([parent, change]);
    const m = await mirrorFromOrg('dev', '68.0', async (path, body) => {
      const soql = decodeURIComponent(path);
      if (soql.includes('FROM CustomObject')) return { done: true, records: [{ attributes: {}, Id: '01I00000000000PAAA', DeveloperName: 'Parent', NamespacePrefix: null }] };
      if (soql.includes('FROM CustomField')) {
        expect(soql).not.toContain('changeevent');
        return { done: true, records: ['Total', 'Open', 'Last'].map((n, i) => ({ attributes: {}, Id: `00N${i}`, DeveloperName: n, NamespacePrefix: null, TableEnumOrId: '01I00000000000PAAA' })) };
      }
      if (path === '/tooling/composite/batch') {
        const meta: Record<string, [string, unknown]> = {
          '00N0': ['Parent__c.Total__c', { summaryForeignKey: 'Child__c.Parent__c', summaryOperation: 'sum', summarizedField: 'Child__c.Amount__c', summaryFilterItems: [] }],
          '00N1': ['Parent__c.Open__c', { summaryForeignKey: 'Child__c.Parent__c', summaryOperation: 'count', summarizedField: null, summaryFilterItems: [{ field: 'Child__c.Kind__c', operation: 'equals', value: 'Open', valueField: null }] }],
          '00N2': ['Parent__c.Last__c', { summaryForeignKey: 'Child__c.Parent__c', summaryOperation: 'max', summarizedField: 'Child__c.When__c', summaryFilterItems: [] }],
        };
        const reqs = (body as { batchRequests: { url: string }[] }).batchRequests;
        return { results: reqs.map((r) => { const [FullName, Metadata] = meta[r.url.split('/').pop()!]!; return { statusCode: 200, result: { FullName, Metadata } }; }) };
      }
      return rest(path, body);
    });
    const field = (o: string, f: string) => m.objects.find((x) => x.name === o)!.fields.find((x) => x.name === f)!;
    expect(m.skipped).toEqual([]);
    expect(field('Parent__c', 'Total__c').rollup).toEqual({ op: 'sum', child: 'Child__c', field: 'Parent__c', summarized: 'Amount__c' });
    expect(field('Parent__c', 'Open__c').rollup).toEqual({ op: 'count', child: 'Child__c', field: 'Parent__c', filters: [{ field: 'Kind__c', operation: 'equals', value: 'Open' }] });
    expect(field('Parent__c', 'Last__c').rollup).toMatchObject({ op: 'max', summarized: 'When__c' });
    expect(field('Parent__ChangeEvent', 'Total__c')).not.toHaveProperty('rollup');
  });

  it('keeps roll-ups without their definition when the Tooling API cannot read them, and says so', async () => {
    const total = { name: 'Total__c', label: 'Total', type: 'double', calculated: true, calculatedFormula: null, custom: true, referenceTo: [], picklistValues: [] };
    const parent: Describe = { ...widget, name: 'Parent__c', fields: [{ name: 'Id', label: 'Id', type: 'id' }, total] };
    const { rest } = fakeOrg([parent]);
    const m = await mirrorFromOrg('dev', '68.0', async (path, body) => {
      if (decodeURIComponent(path).includes('FROM CustomObject')) throw new Error('INSUFFICIENT_ACCESS');
      return rest(path, body);
    });
    expect(m.complete).toBe(true);
    expect(m.skipped).toEqual(['roll-ups: INSUFFICIENT_ACCESS']);
    expect(m.objects[0]!.fields.find((f) => f.name === 'Total__c')).not.toHaveProperty('rollup');
  });

  it('skips custom metadata records it cannot query, and stays complete', async () => {
    const { rest } = fakeOrg([mdt]);
    const broken: Rest = async (path, body) => {
      if (path.startsWith('/query') && decodeURIComponent(path).includes('FROM Setting__mdt')) throw new Error('INVALID_FIELD');
      return rest(path, body);
    };
    const m = await mirrorFromOrg('dev', '68.0', broken);
    expect(m.complete).toBe(true);
    expect(m.customMetadata.size).toBe(0);
    expect(m.skipped).toEqual(['records of Setting__mdt: INVALID_FIELD']);
  });
});

describe('installedNamespaces', () => {
  it('groups packages by namespace; a namespace is managed unless all its packages are unlocked', async () => {
    const pkg = (ns: string | null, name: string, option: string | null) => ({ SubscriberPackage: { NamespacePrefix: ns, Name: name }, SubscriberPackageVersion: { Package2ContainerOptions: option } });
    const rest: Rest = async () => ({
      records: [pkg('lib', 'Query Lib', 'Unlocked'), pkg('Log', 'Logger', 'Managed'), pkg(null, 'Flows', 'Unlocked'), pkg('lib', 'DML Lib', 'Unlocked'), pkg('old', 'First gen', null)],
    });
    expect(await installedNamespaces(rest)).toEqual([
      { namespace: 'lib', managed: false, packages: ['Query Lib', 'DML Lib'] },
      { namespace: 'Log', managed: true, packages: ['Logger'] },
      { namespace: 'old', managed: true, packages: ['First gen'] },
    ]);
  });
});


/** An EntityParticle row with defaults. */
function particle(entity: string, p: Partial<Particle> & { QualifiedApiName: string; DataType: string }): Particle {
  return { EntityDefinition: { QualifiedApiName: entity }, Label: p.QualifiedApiName, IsCreatable: false, IsUpdatable: false, ...p };
}

/** The particles of a describe: the same fields and flags. */
function particlesFor(d: Describe): Particle[] {
  return d.fields.map((f) => particle(d.name, { QualifiedApiName: f.name, DataType: f.type, IsCreatable: !!f.createable, IsUpdatable: !!f.updateable }));
}
