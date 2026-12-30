// Record elements on an empty collection (#193, with #184).
import { FAULT, ask, assign, cond, item, list, on, rec, ref, start, v } from '../ask.ts';
import { go } from '../fixtures.ts';

const rows = 'vRows';
const dml: Record<string, (x: object) => object> = {
  create: (x) => ({ recordCreates: [{ name: 'Do', inputReference: rows, connector: 'After', ...x }] }),
  delete: (x) => ({ recordDeletes: [{ name: 'Do', inputReference: rows, connector: 'After', ...x }] }),
  update: (x) => ({ recordUpdates: [{ name: 'Do', inputReference: rows, connector: 'After', ...x }] }),
};
for (const [verb, part] of Object.entries(dml)) for (const caught of [false, true]) for (const many of [true, false])
  ask(193, `${verb}_${many ? 'list' : 'one'}${caught ? '_caught' : ''}`, [rec(rows, 'Account', { isCollection: many }), v('vOut', 'String'), v('vMsg', 'String'), start('Do'), part(caught ? { faultConnector: 'Fault' } : {}), assign('After', [item('vOut', 'after')]), ...(caught ? [FAULT()] : [])], many ? {
    empty: go(`'${rows}' => new List<Account>()`, 'vOut,vMsg'), nothing: go('', 'vOut,vMsg'), blankRow: go(`'${rows}' => new List<Account>{new Account()}`, 'vOut,vMsg'),
  } : { nothing: go('', 'vOut,vMsg'), blankRow: go(`'${rows}' => new Account()`, 'vOut,vMsg') });

for (const [verb, part] of Object.entries(dml)) {
  ask(193, `${verb}_emptied_contacts`, [rec(rows, 'Contact', { isCollection: true }), rec('vAll', 'Contact', { isCollection: true }), v('vOut', 'String'), start('Cut'), assign('Cut', [item(rows, ref('vAll'), 'Add'), item(rows, ref('vAll'), 'RemoveAll')], 'Do'), part({}), assign('After', [item('vOut', 'after')])], {
    two: go("'vAll' => new List<Contact>{new Contact(LastName = 'a'), new Contact(LastName = 'b')}", 'vOut,vRows'),
  });
  ask(193, `${verb}_found_none`, [v('vOut', 'String'), v('vMsg', 'String'), start('G'), { recordLookups: [{ name: 'G', object: 'Contact', getFirstRecordOnly: false, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'LastName', operator: 'EqualTo', value: 'hq nobody' }], connector: 'Do' }] },
    { [verb === 'create' ? 'recordCreates' : verb === 'delete' ? 'recordDeletes' : 'recordUpdates']: [{ name: 'Do', inputReference: 'G', connector: 'After' }] }, assign('After', [item('vOut', 'after')])], { run: go('', 'vOut') });
  const n = `${verb}_saved`;
  ask(193, n, [on('Account', 'RecordAfterSave', ['Site', `Hq_193_${n}`], 'Do'), rec(rows, 'Contact', { isCollection: true }), { [verb === 'create' ? 'recordCreates' : verb === 'delete' ? 'recordDeletes' : 'recordUpdates']: [{ name: 'Do', inputReference: rows }] }], {
    twoTwice: "Integer d = Limits.getDmlStatements(), w = Limits.getDmlRows(); try { insert new List<Account>{new Account(Name = 'a', Site = F), new Account(Name = 'b', Site = F)}; insert new Account(Name = 'c', Site = F); } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } Hq_T.say('dml ' + (Limits.getDmlStatements() - d) + ', rows ' + (Limits.getDmlRows() - w));",
  });
}

const after = [v('vOut', 'String'), assign('After', [item('vOut', 'after')])];
const caughtBy = (name: string, message: string, then: string) => assign(name, [item(message, ref('$Flow.FaultMessage'))], then);
const act = (kind: 'recordCreates' | 'recordDeletes', name: string, inputReference: string, x: object) => ({ [kind]: [{ name, inputReference, ...x }] });
const typed = [rec('vRows', 'Case', { isCollection: true }), rec('vOne', 'Opportunity'), ...after, start('Many')];
const typedRuns = { nothing: go('', 'vOut,vMsg,vRows,vOne'), emptyList: go("'vRows' => new List<Case>()", 'vOut,vMsg,vRows,vOne') };
ask(193, 'Prove_create_both', [...typed, v('vMsg', 'String'), act('recordCreates', 'Many', 'vRows', { connector: 'Single' }), act('recordCreates', 'Single', 'vOne', { connector: 'After' })], typedRuns);
ask(193, 'Prove_delete_both_caught', [...typed, v('vMsg', 'String'), v('vSecond', 'String'), act('recordDeletes', 'Many', 'vRows', { connector: 'Single', faultConnector: 'First' }), caughtBy('First', 'vMsg', 'Single'), act('recordDeletes', 'Single', 'vOne', { connector: 'After', faultConnector: 'Second' }), caughtBy('Second', 'vSecond', 'After')], typedRuns);
ask(193, 'Prove_create_in_loop', [rec('vRows', 'Case', { isCollection: true }), list('vTexts', 'String'), ...after, start('L'), { loops: [{ name: 'L', collectionReference: 'vTexts', iterationOrder: 'Asc', nextValueConnector: 'Do', noMoreValuesConnector: 'After' }] }, act('recordCreates', 'Do', 'vRows', { connector: 'L' })], {
  three: go("'vTexts' => new List<String>{'a','b','c'}"),
});
for (const [kind, verb] of [['recordCreates', 'create'], ['recordDeletes', 'delete']] as const)
  ask(193, `Prove_${verb}_unfound`, [...after, v('vMsg', 'String'), start('G'), { recordLookups: [{ name: 'G', object: 'Case', getFirstRecordOnly: true, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'Subject', operator: 'EqualTo', value: 'hq nobody' }], connector: 'Do' }] }, act(kind, 'Do', 'G', { connector: 'After' })], { run: go('', 'vOut') });

const measured = (work: string, look: string) => `Integer d = Limits.getDmlStatements(), w = Limits.getDmlRows(); ${work} Hq_T.say('dml ' + (Limits.getDmlStatements() - d) + ', rows ' + (Limits.getDmlRows() - w)); ${look}`;
const contacts = (names: readonly string[]) => `new List<Contact>{${names.map((n) => `new Contact(LastName = '${n}', Department = F)`).join(', ')}}`;
const each = (names: readonly string[]) => `for (Database.SaveResult r : Database.insert(${contacts(names)}, false)) Hq_T.say(r.isSuccess() ? 'saved' : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage());`;
const cases = "for (Case k : [SELECT Subject, Description FROM Case ORDER BY Subject]) Hq_T.say(k.Subject + ' | ' + k.Description);";
for (const caught of [false, true]) {
  const n = `Prove_create_mixed${caught ? '_caught' : ''}`;
  ask(193, n, [on('Contact', 'RecordAfterSave', ['Department', `Hq_193_${n}`], 'D'), rec('vNew', 'Case'), rec('vRows', 'Case', { isCollection: true }), v('vMsg', 'String'),
    { decisions: [{ name: 'D', defaultConnector: 'Do', defaultConnectorLabel: 'no', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('$Record.LastName', 'StartsWith', 'full')], connector: 'Fill' }] }] },
    assign('Fill', [item('vNew.Subject', ref('$Record.LastName')), item('vRows', ref('vNew'), 'Add'), item('vRows', ref('vNew'), 'Add')], 'Do'),
    act('recordCreates', 'Do', 'vRows', caught ? { faultConnector: 'Fault' } : {}), ...(caught ? [FAULT()] : [])], {
    oneOfThree: measured(each(['full', 'none one', 'none two']), cases), twoOfThree: measured(each(['none', 'full one', 'full two']), cases),
  });
  const x = `Prove_delete_mixed${caught ? '_caught' : ''}`;
  ask(193, x, [on('Contact', 'RecordAfterSave', ['Department', `Hq_193_${x}`], 'G'), rec('vCase', 'Case'),
    { recordLookups: [{ name: 'G', object: 'Case', getFirstRecordOnly: false, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'Subject', operator: 'EqualTo', value: ref('$Record.LastName') }], connector: 'Do' }] },
    act('recordDeletes', 'Do', 'G', caught ? { faultConnector: 'Fault' } : {}),
    ...(caught ? [assign('Fault', [item('vCase.Subject', 'caught'), item('vCase.Description', ref('$Flow.FaultMessage'))], 'Note'), { recordCreates: [{ name: 'Note', inputReference: 'vCase' }] }] : [])], {
    oneOfTwo: `insert new Case(Subject = 'full'); ${measured(each(['full', 'none']), cases)}`,
    noneOfTwo: measured(each(['none', 'nobody']), cases),
    both: `insert new List<Case>{new Case(Subject = 'full'), new Case(Subject = 'also')}; ${measured(each(['full', 'also']), cases)}`,
  });
}
