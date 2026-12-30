// Record elements on an empty collection (#193, with #184).
import { FAULT, ask, assign, item, on, rec, ref, start, v } from '../ask.ts';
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
