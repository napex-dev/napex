import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { answersTo, classesOf, report, thinned, type Group, type Probe } from './compile-hunt.ts';



interface Given {
  main: string;
  other: string;
  mergeable: string[];
  unmergeable: string;
  readonly: string[];
  upsertFields: string[];
  fields: [string, string][];
  binds: string[];
  child: string;
  parent: string;
  parentField: string;
  polymorphic: [string, string, string[]];
}

const FIRST: Given = {
  main: 'Account',
  other: 'Contact',
  mergeable: ['Account', 'Contact'],
  unmergeable: 'Opportunity',
  readonly: ['User', 'Profile', 'AccountHistory', 'OpportunityStage', 'RecordType'],
  upsertFields: ['Account.Id', 'Account.Name', 'Account.OwnerId', 'Account.Website', 'Contact.Email', 'Contact.Id', 'Account.Nope'],
  fields: [
    ['Account', 'Id'], ['Account', 'OwnerId'], ['Account', 'Name'], ['Account', 'Description'], ['Account', 'AnnualRevenue'],
    ['Account', 'NumberOfEmployees'], ['Account', 'CreatedDate'], ['Account', 'IsDeleted'], ['Account', 'Industry'], ['Account', 'Website'],
    ['Account', 'BillingLatitude'], ['Contact', 'Birthdate'], ['Contact', 'Email'], ['Account', 'BillingAddress'], ['Account', 'Phone'],
  ],
  binds: ['String', 'Integer', 'Long', 'Decimal', 'Double', 'Boolean', 'Date', 'Datetime', 'Time', 'Id', 'Blob', 'Object', 'Account', 'Contact', 'SObject', 'List<String>', 'List<Id>', 'Set<Id>', 'Set<String>', 'List<Integer>', 'List<Account>', 'Map<Id, Account>', 'List<Date>', 'null'],
  child: 'Contacts',
  parent: 'Account',
  parentField: 'Name',
  polymorphic: ['Task', 'What', ['Account', 'Opportunity']],
};

const SECOND: Given = {
  main: 'Case',
  other: 'Lead',
  mergeable: ['Lead', 'Case'],
  unmergeable: 'Campaign',
  readonly: ['Organization', 'UserRole', 'ApexClass', 'CaseHistory', 'LeadStatus', 'Group'],
  upsertFields: ['Case.Id', 'Case.Subject', 'Case.CaseNumber', 'Case.AccountId', 'Lead.Email', 'User.Username', 'Lead.Nope'],
  fields: [
    ['Case', 'Id'], ['Case', 'AccountId'], ['Case', 'Subject'], ['Case', 'CaseNumber'], ['Case', 'ClosedDate'], ['Case', 'IsClosed'],
    ['Case', 'Status'], ['Lead', 'Description'], ['Lead', 'ConvertedDate'], ['Opportunity', 'Amount'], ['Opportunity', 'CloseDate'],
    ['Opportunity', 'Probability'], ['BusinessHours', 'MondayStartTime'], ['Document', 'Body'], ['Lead', 'NumberOfEmployees'], ['Lead', 'Address'],
  ],
  binds: ['String', 'Integer', 'Long', 'Decimal', 'Double', 'Boolean', 'Date', 'Datetime', 'Time', 'Id', 'Blob', 'Object', 'Case', 'Lead', 'Exception', 'List<SObject>', 'List<Object>', 'Set<Integer>', 'List<Decimal>', 'List<Datetime>', 'List<Case>', 'List<Time>', 'Map<String, String>', 'List<List<String>>', 'String[]', 'System.Version', 'List<Boolean>'],
  child: 'CaseComments',
  parent: 'Account',
  parentField: 'Name',
  polymorphic: ['Event', 'Who', ['Contact', 'Lead']],
};

const { values, positionals } = parseArgs({ allowPositionals: true, options: { types: { type: 'string', default: 'first' }, stored: { type: 'boolean' }, keep: { type: 'string' } } });
const [folder] = positionals;
if (!folder || !['first', 'second'].includes(values.types)) {
  console.error('usage: node --experimental-transform-types --stack-size=4000 scripts/hunt-soql-dml.ts <folder> [--types first|second] [--stored] [--keep <file>]');
  process.exit(2);
}
const g = values.types === 'first' ? FIRST : SECOND;

const probe = (body: string, ...types: string[]) => `(${types.map((t, i) => `${t} p${i}`).join(', ')}) { ${body} }`;
const LITERALS = ["'abc'", "''", '1', '1.5', 'true', 'null', '2020-01-01', '2020-01-01T00:00:00Z', '12:00:00.000Z', 'TODAY', 'LAST_N_DAYS:3', 'THIS_MONTH', "'001000000000001AAA'"];
const ACCESS = ['', ' as user', ' as system'];

function dml(): string[] {
  const { main: m, other: o } = g;
  const operands = [m, o, 'SObject', `List<${m}>`, `Set<${m}>`, `Map<Id, ${m}>`, 'List<SObject>', 'List<Object>', 'List<List<SObject>>', 'Id', 'List<Id>', 'Set<Id>', 'String', 'List<String>', 'Object', 'Integer', 'Version', 'List<Version>', `Iterable<${m}>`, `${m}[]`, 'AggregateResult', 'List<AggregateResult>'];
  const written = ['null', `new ${m}()`, `new List<${m}>()`, `[SELECT Id FROM ${m} LIMIT 1]`, `[SELECT COUNT() FROM ${m}]`, `[SELECT COUNT(Id) FROM ${m}]`, `(${m}) null`, `new Map<Id, ${m}>().values()`, `new Map<Id, ${m}>().keySet()`, "'001000000000001AAA'"];
  const out: string[] = [];
  for (const op of ['insert', 'update', 'upsert', 'delete', 'undelete'])
    for (const access of ACCESS) {
      for (const t of operands) out.push(probe(`${op}${access} p0;`, t));
      for (const w of written) out.push(probe(`${op}${access} ${w};`));
    }
  for (const field of g.upsertFields)
    for (const t of [m, o, `List<${m}>`, `List<${o}>`, 'SObject', 'List<SObject>', 'Id']) out.push(probe(`upsert p0 ${field};`, t));
  for (const t of [m, `List<${m}>`, o]) {
    out.push(probe(`upsert as user p0 ${g.upsertFields[0]};`, t));
    out.push(probe('upsert p0 p1;', t, 'Schema.SObjectField'));
    out.push(probe('upsert p0 Id;', t));
  }
  for (const ro of g.readonly)
    for (const op of ['insert', 'update', 'upsert', 'delete', 'undelete']) out.push(probe(`${op} p0;`, ro), probe(`${op} p0;`, `List<${ro}>`), probe(`${op} as user p0;`, ro));
  const merged = [m, o, `List<${m}>`, `List<${o}>`, 'SObject', 'List<SObject>', 'Id', 'List<Id>', 'Set<Id>', 'String', 'Object', `Set<${m}>`, `${m}[]`, 'List<String>'];
  for (const master of [...g.mergeable, g.unmergeable, 'SObject', `List<${m}>`, 'Id', 'Object']) for (const t of merged) out.push(probe('merge p0 p1;', master, t));
  for (const type of g.mergeable) for (const access of ACCESS) out.push(probe(`merge${access} p0 p1;`, type, type), probe(`merge${access} p0 null;`, type), probe(`merge${access} p0 new ${type}();`, type), probe(`merge${access} p0 [SELECT Id FROM ${type} LIMIT 1];`, type));
  return out;
}

const listOf = (t: string) => `List<${t}>`;

function binds(): string[] {
  const out: string[] = [];
  for (const [object, field] of g.fields)
    for (const t of g.binds)
      for (const op of ['=', 'IN', 'LIKE', '<']) {
        const value = t === 'null' ? 'null' : 'p0';
        out.push(probe(`List<SObject> x = [SELECT Id FROM ${object} WHERE ${field} ${op} :${value}];`, ...(t === 'null' ? [] : [t])));
      }
  for (const [object, field] of g.fields.slice(0, 8))
    for (const t of g.binds.filter((t) => t !== 'null')) out.push(probe(`List<SObject> x = [SELECT Id FROM ${object} WHERE ${field} != :p0];`, t), probe(`List<SObject> x = [SELECT Id FROM ${object} WHERE ${field} NOT IN :p0];`, listOf(t)));
  return out;
}

function literals(): string[] {
  const out: string[] = [];
  for (const [object, field] of g.fields) {
    for (const v of LITERALS)
      for (const where of [`${field} = ${v}`, `${field} < ${v}`, `${field} IN (${v})`]) out.push(probe(`List<SObject> x = [SELECT Id FROM ${object} WHERE ${where}];`));
    for (const where of [`${field} LIKE 'a%'`, `${field} INCLUDES ('a')`, `${field} EXCLUDES ('a;b')`, `${field} = 'a' AND ${field} = 1`, `NOT ${field} = null`]) out.push(probe(`List<SObject> x = [SELECT Id FROM ${object} WHERE ${where}];`));
  }
  return out;
}

function columns(): string[] {
  const out: string[] = [];
  for (const [object, field] of g.fields) {
    const q = (select: string, tail = '') => out.push(probe(`Object x = [SELECT ${select} FROM ${object}${tail}];`));
    q('Id', ` ORDER BY ${field}`);
    q('Id', ` ORDER BY ${field} DESC NULLS LAST`);
    q(`${field}`, ` GROUP BY ${field}`);
    q('COUNT(Id)', ` GROUP BY ${field}`);
    q(field);
    for (const fn of ['COUNT', 'COUNT_DISTINCT', 'SUM', 'AVG', 'MIN', 'MAX', 'CALENDAR_YEAR', 'HOUR_IN_DAY', 'DAY_ONLY', 'toLabel', 'FORMAT', 'convertCurrency']) q(`${fn}(${field})`);
    for (const fn of ['CALENDAR_MONTH', 'DAY_ONLY']) {
      q(`${fn}(${field})`, ` GROUP BY ${fn}(${field})`);
      q('Id', ` WHERE ${fn}(${field}) = 1`);
    }
    q(field, ` GROUP BY ROLLUP(${field})`);
    q('COUNT(Id)', ` GROUP BY ${field} HAVING ${field} != null`);
    q('COUNT(Id)', ` GROUP BY ${field} ORDER BY ${field}`);
    q('COUNT(Id)', ` GROUP BY Id HAVING MAX(${field}) != null`);
  }
  return out;
}

function shapes(): string[] {
  const { main: m, other: o, child, parent, parentField: pf } = g;
  const [poly, rel, whens] = g.polymorphic;
  const queries = [
    `SELECT Nope FROM ${m}`, `SELECT Id, Nope__c FROM ${m}`, `SELECT Id FROM Nope`, `SELECT Id FROM Nope__c`, `SELECT Nope__r.Name FROM ${m}`, `SELECT Nope.Name FROM ${m}`,
    `SELECT ${parent}.Nope FROM ${o === 'Lead' ? m : o}`, `SELECT Owner.Nope FROM ${m}`, `SELECT Id FROM ${m} WHERE Nope = 1`, `SELECT Id FROM ${m} WHERE Nope.Name = 'a'`,
    `SELECT Id FROM ${m} ORDER BY Nope`, `SELECT Id FROM ${m} GROUP BY Nope`, `SELECT COUNT(Nope) FROM ${m}`, `SELECT MAX(Nope) FROM ${m}`, `SELECT COUNT(Id) FROM ${m} GROUP BY Id HAVING COUNT(Nope) > 1`,
    `SELECT Id, (SELECT Id FROM ${child}) FROM ${m}`, `SELECT Id, (SELECT Nope FROM ${child}) FROM ${m}`, `SELECT Id, (SELECT Id FROM Nopes) FROM ${m}`, `SELECT Id, (SELECT Id FROM ${m}) FROM ${m}`,
    `SELECT Id, (SELECT Id FROM ${child} WHERE Nope = 1) FROM ${m}`, `SELECT Id, (SELECT Id FROM ${child} ORDER BY Nope) FROM ${m}`, `SELECT Id, (SELECT Id, (SELECT Id FROM Nopes) FROM ${child}) FROM ${m}`,
    `SELECT Id, (SELECT COUNT(Id) FROM ${child}) FROM ${m}`, `SELECT Id, (SELECT Id FROM ${child} LIMIT 1) FROM ${m}`,
    `SELECT Id FROM ${m} WHERE Id IN (SELECT Id FROM ${m})`, `SELECT Id FROM ${m} WHERE Id IN (SELECT Nope FROM ${m})`, `SELECT Id FROM ${m} WHERE Id IN (SELECT Id FROM Nope)`, `SELECT Id FROM ${m} WHERE Name IN (SELECT Id FROM ${m})`,
    `SELECT Id FROM ${m} WHERE Id IN (SELECT Id, OwnerId FROM ${m})`, `SELECT Id FROM ${m} WHERE Id NOT IN (SELECT OwnerId FROM ${m})`,
    `SELECT Id, Id FROM ${m}`, `SELECT Id a FROM ${m}`, `SELECT COUNT(Id) a, COUNT(OwnerId) a FROM ${m}`, `SELECT OwnerId a, COUNT(Id) a FROM ${m} GROUP BY OwnerId`, `SELECT OwnerId o, COUNT(Id) FROM ${m} GROUP BY OwnerId`,
    `SELECT OwnerId, COUNT(Id) FROM ${m}`, `SELECT Id, COUNT(Id) FROM ${m} GROUP BY OwnerId`, `SELECT OwnerId FROM ${m} GROUP BY Id`, `SELECT CreatedById FROM ${m} GROUP BY OwnerId`, 
    `SELECT COUNT(Id) FROM ${m} LIMIT 1`, `SELECT COUNT() FROM ${m} LIMIT 1`, `SELECT COUNT() FROM ${m} ORDER BY Id`, `SELECT COUNT() FROM ${m} GROUP BY OwnerId`, `SELECT COUNT(Id) FROM ${m} ORDER BY Id`, `SELECT COUNT(Id) FROM ${m} GROUP BY OwnerId ORDER BY CreatedDate`,
    `SELECT COUNT(Id) FROM ${m} GROUP BY OwnerId ORDER BY COUNT(Id)`, `SELECT Id FROM ${m} ORDER BY COUNT(Id)`, `SELECT Id FROM ${m} WHERE COUNT(Id) > 1`,
    `SELECT COUNT(Id) FROM ${m} GROUP BY OwnerId HAVING CreatedDate = TODAY`, `SELECT COUNT(Id) FROM ${m} GROUP BY OwnerId HAVING COUNT(Id) > :p0`, `SELECT COUNT(Id) FROM ${m} GROUP BY OwnerId OFFSET 1`, `SELECT COUNT(Id) FROM ${m} GROUP BY OwnerId, OwnerId`,
    `SELECT COUNT(Id) FROM ${m} GROUP BY OwnerId, CreatedById, Id, LastModifiedById`, `SELECT COUNT(Id) FROM ${m} GROUP BY CUBE(OwnerId)`, `SELECT COUNT(Id), GROUPING(OwnerId) FROM ${m} GROUP BY ROLLUP(OwnerId)`, `SELECT GROUPING(OwnerId) FROM ${m} GROUP BY OwnerId`,
    `SELECT COUNT(Id) FROM ${m} FOR UPDATE`, `SELECT Id FROM ${m} ORDER BY Id FOR UPDATE`, `SELECT Id FROM ${m} FOR UPDATE`, `SELECT Id FROM ${m} LIMIT 1 FOR UPDATE`, `SELECT Id FROM ${m} FOR VIEW`, `SELECT Id FROM ${m} FOR REFERENCE`, `SELECT Id FROM ${m} WHERE Id != null WITH USER_MODE FOR UPDATE`,
    `SELECT Id FROM ${m} WITH USER_MODE`, `SELECT Id FROM ${m} WITH SYSTEM_MODE`, `SELECT Id FROM ${m} WITH SECURITY_ENFORCED`, `SELECT Id FROM ${m} WITH DATA CATEGORY Geography__c AT usa__c`,
    `SELECT FIELDS(ALL) FROM ${m}`, `SELECT FIELDS(ALL) FROM ${m} LIMIT 1`, `SELECT FIELDS(ALL) FROM ${m} LIMIT 201`, `SELECT FIELDS(STANDARD) FROM ${m}`, `SELECT FIELDS(CUSTOM) FROM ${m}`, `SELECT FIELDS(CUSTOM) FROM ${m} LIMIT 200`, `SELECT FIELDS(STANDARD), Id FROM ${m}`,
    `SELECT Id FROM ${m} ALL ROWS`, `SELECT Id FROM ${m} WHERE IsDeleted = true ALL ROWS`, `SELECT Id FROM ${m} LIMIT 1 ALL ROWS`,
    `SELECT Id FROM ${m} USING SCOPE Mine`, `SELECT Id FROM ${m} USING SCOPE Nope`, `SELECT Id FROM ${m} OFFSET 2001`, `SELECT Id FROM ${m} LIMIT 0`,
    `SELECT TYPEOF ${rel} WHEN ${whens[0]} THEN Id WHEN ${whens[1]} THEN Name END FROM ${poly}`, `SELECT TYPEOF ${rel} WHEN ${whens[0]} THEN Nope END FROM ${poly}`, `SELECT TYPEOF ${rel} WHEN Nope THEN Id END FROM ${poly}`, `SELECT TYPEOF ${rel} WHEN ${whens[0]} THEN Id ELSE Nope END FROM ${poly}`,
    `SELECT TYPEOF Nope WHEN ${whens[0]} THEN Id END FROM ${poly}`, `SELECT TYPEOF Owner WHEN User THEN Id END FROM ${m}`, `SELECT TYPEOF ${rel} WHEN User THEN Id END FROM ${poly}`, `SELECT ${rel}.Name FROM ${poly}`, `SELECT ${rel}.Type, ${rel}.Nope FROM ${poly}`,
    `SELECT Id FROM ${poly} WHERE ${rel}.Type = '${whens[0]}'`, `SELECT Id FROM ${poly} WHERE ${rel}.Type IN ('${whens[0]}')`, `SELECT ${parent}.${pf} FROM ${m === 'Account' ? 'Contact' : m}`, `SELECT Owner.Profile.Name FROM ${m}`, `SELECT Owner.Profile.CreatedBy.Profile.CreatedBy.Profile.Name FROM ${m}`,
    `SELECT Id FROM ${m} WHERE Owner.Nope = 'a'`, `SELECT Id FROM ${m} ORDER BY Owner.Nope`, `SELECT Owner.Name FROM ${m} GROUP BY Owner.Name`, `SELECT Name FROM ${m} GROUP BY Owner.Name`, `SELECT toLabel(Id) FROM ${m}`, `SELECT ${m}.Id FROM ${m}`, `SELECT x.Id FROM ${m} x`,
    `SELECT Id FROM ${m} WHERE Id = :p0.Id`, `SELECT Id FROM ${m} WHERE Id = :p0.Nope`, `SELECT Id FROM ${m} WHERE Id = :nope`, `SELECT Id FROM ${m} WHERE Id IN :nope`, `SELECT Id FROM ${m} LIMIT :nope`, `SELECT Id FROM ${m} WHERE Name = :p0.size()`, `SELECT Id FROM ${m} WHERE Name = :('a' + 1)`, `SELECT Id FROM ${m} WHERE CreatedDate = :(1 + 1)`, `SELECT Id FROM ${m} WHERE CreatedDate = :System.today()`, `SELECT Id FROM ${m} WHERE Name = :UserInfo.getUserId()`, `SELECT Id FROM ${m} WHERE Id = :UserInfo.getUserId()`, `SELECT Id FROM ${m} WHERE Name = :p0.size() + 1`,
  ];
  const out = queries.map((q) => probe(`Object x = [${q}];`, ...(q.includes('p0') ? [m] : [])));
  for (const t of [...g.binds, 'Version']) {
    const [v, types] = t === 'null' ? ['null', []] : ['p0', [t]];
    out.push(probe(`Object x = [SELECT Id FROM ${m} LIMIT :${v}];`, ...types), probe(`Object x = [SELECT Id FROM ${m} OFFSET :${v}];`, ...types), probe(`Object x = [SELECT Id FROM ${m} WHERE Id IN (:${v}, :${v})];`, ...types), probe(`Object x = [SELECT Id, (SELECT Id FROM ${child} LIMIT :${v}) FROM ${m}];`, ...types), probe(`Object x = [SELECT COUNT(Id) FROM ${m} GROUP BY OwnerId HAVING COUNT(Id) > :${v}];`, ...types));
  }
  return out;
}

function targets(): string[] {
  const { main: m, other: o } = g;
  const queries = [`SELECT Id FROM ${m}`, `SELECT COUNT() FROM ${m}`, `SELECT COUNT(Id) FROM ${m}`, `SELECT OwnerId, COUNT(Id) FROM ${m} GROUP BY OwnerId`, `SELECT OwnerId FROM ${m} GROUP BY OwnerId`, `SELECT MAX(CreatedDate) d FROM ${m}`, `SELECT Id FROM ${m} LIMIT 1`, `SELECT Id, Owner.Name FROM ${m}`, `FIND 'abc' RETURNING ${m}`];
  const types = [m, o, 'SObject', 'AggregateResult', 'Object', 'Integer', 'Long', 'Decimal', 'Double', 'String', 'Id', 'Boolean', `List<${m}>`, `List<${o}>`, 'List<SObject>', 'List<AggregateResult>', 'List<Object>', 'List<Integer>', 'List<String>', 'List<Id>', `Set<${m}>`, `Map<Id, ${m}>`, `${m}[]`, `Iterable<${m}>`, 'List<List<SObject>>', `List<List<${m}>>`, 'Version', 'List<Version>', `Iterator<${m}>`];
  const out: string[] = [];
  for (const q of queries) {
    for (const t of types) out.push(probe(`${t} x = [${q}];`), probe(`p0 = [${q}];`, t), probe(`for (${t} x : [${q}]) {}`));
    for (const tail of ['.size()', '.Id', '.Name', '[0]', '[0].Id', '.isEmpty()', ' + 1', ' == null', '.get(\'expr0\')', '.intValue()']) out.push(probe(`Object x = [${q}]${tail};`));
    out.push(probe(`[${q}];`), probe(`System.debug([${q}]);`), probe(`if ([${q}] > 0) {}`), probe(`Integer x = 1 + [${q}];`));
  }
  const iterated = [m, 'SObject', `List<${m}>`, 'List<SObject>', `Set<${m}>`, 'List<Object>', `Map<Id, ${m}>`, 'String', `Iterable<${m}>`, `Iterator<${m}>`, `${m}[]`, 'Object', 'List<AggregateResult>', 'Integer', `List<List<${m}>>`];
  for (const t of types) for (const i of iterated) out.push(probe(`for (${t} x : p0) {}`, i));
  return out;
}

function sosl(): string[] {
  const { main: m, other: o } = g;
  const [poly] = g.polymorphic;
  const finds = [
    `FIND 'abc'`, `FIND 'abc' RETURNING ${m}`, `FIND 'abc' RETURNING ${m}(Id, Name), ${o}`, `FIND 'abc' RETURNING Nope`, `FIND 'abc' RETURNING ${m}(Nope)`, `FIND 'abc' RETURNING ${m}(Id WHERE Nope = 1)`, `FIND 'abc' RETURNING ${m}(Id ORDER BY Nope)`,
    `FIND 'abc' RETURNING ${m}(Id LIMIT 1 OFFSET 1)`, `FIND 'abc' RETURNING ${m}(Id WHERE CreatedDate = 1)`, `FIND 'abc' RETURNING ${m}(Id WHERE CreatedDate = TODAY)`, `FIND 'abc' RETURNING ${m}(Id ORDER BY Description)`, `FIND 'abc' RETURNING ${m}(Id), ${m}(Id)`,
    `FIND 'abc' IN ALL FIELDS`, `FIND 'abc' IN NAME FIELDS RETURNING ${m}`, `FIND 'abc' RETURNING ${m} LIMIT 1`, `FIND 'a' RETURNING ${m}`, `FIND '' RETURNING ${m}`,
    `FIND 'abc' RETURNING ${m}(Id) WITH USER_MODE`, `FIND 'abc' RETURNING ${m}(Id) WITH SYSTEM_MODE`, `FIND 'abc' RETURNING ${poly}`, `FIND 'abc' RETURNING ${m}(Owner.Name)`, `FIND 'abc' RETURNING ${m}(Owner.Nope)`, `FIND 'abc' RETURNING ${m}(Id WHERE Id = :nope)`, `FIND :nope RETURNING ${m}`,
  ];
  const out = finds.flatMap((q) => [probe(`Object x = [${q}];`), probe(`List<List<SObject>> x = [${q}];`)]);
  for (const t of g.binds) {
    const [v, types] = t === 'null' ? ['null', []] : ['p0', [t]];
    out.push(probe(`Object x = [FIND :${v} RETURNING ${m}];`, ...types), probe(`Object x = [FIND 'abc' RETURNING ${m}(Id LIMIT :${v})];`, ...types), probe(`Object x = [FIND 'abc' RETURNING ${m} LIMIT :${v}];`, ...types), probe(`Object x = [FIND 'abc' RETURNING ${m}(Id WHERE Name = :${v})];`, ...types), probe(`Object x = [FIND 'abc' RETURNING ${m}(Id WHERE Id IN :${v})];`, ...types));
  }
  return out;
}

const groups: Group[] = Object.entries({ dml, binds, literals, columns, shapes, targets, sosl }).map(([stem, probes]) => ({ stem, probes: [...new Set(probes())] }));
const compared = await answersTo(folder, 'soql-dml', () => classesOf('Sb_Sq', groups), values.stored);
report(folder, compared);

const ON_THE_QUERY = /\] ?(\.|\[|\+|==)|\{ \[|System\.debug\(\[|if \(\[|\+ \[/;

if (values.keep) {
  const prefix = values.types === 'first' ? 'Sb_Qa' : 'Sb_Qb';
  const what = ({ line, org }: Probe) => (org?.split('\n').at(-1) ?? (line.split('{ ')[1] ?? '')).replace(/'[^']*'|\b(Account|Contact|Case|Lead)\b|:?p\d/g, '').slice(0, 45);
  writeFileSync(values.keep, `${classesOf(prefix, [{ stem: 'Query', probes: thinned(compared.filter((p) => p.kind === 'agree' && !ON_THE_QUERY.test(p.line)), what, () => 1) }])}\n`);
}
