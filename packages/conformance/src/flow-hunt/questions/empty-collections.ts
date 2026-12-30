// Record elements on an empty collection (#193, with #184).
import { FAULT, ask, assign, item, rec, start, v } from '../ask.ts';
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
