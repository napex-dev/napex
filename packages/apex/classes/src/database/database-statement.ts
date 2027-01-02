// The DML statements (`insert x;`, `upsert xs Obj.Field;`, `undelete x;`): the one static the interpreter runs every statement through. It reads the statement's arguments and saves; a statement is all or none (docs/explanation/design/data.md, docs/explanation/design/saves.md, cases events/009, 010).

import { undeleteTargets } from './database-undelete.ts';
import { orgRun, saveHost } from '../apex-host/index.ts';
import { NotImplementedError, defineNativeClasses, sobjectFieldOf, type NativeContext, type Value } from '@napex/apex-model';
import { argumentForm, recordsOf } from './dml-call.ts';
import { type Verb, saveChecked, undeleteRows } from '@napex/org/saving';
import { inMode } from '@napex/org/access';
import { countDml, runAs } from '@napex/org/records';

const STATEMENT = '$statement';

const FIELD = 'Schema.SObjectField';

function statement(ctx: NativeContext, [verb, value, token]: Value[]): null {
  const op = (verb as { v: string }).v as Verb;
  const matchOn = token === undefined ? undefined : token?.t === 'Ref' ? sobjectFieldOf(token.v) : undefined;
  if (token !== undefined && !matchOn) throw new NotImplementedError('an upsert statement on something that is no SObjectField', ctx.loc);
  const rows = op === 'undelete' ? undeleteRows(saveHost(ctx), undeleteTargets(ctx, value)) : recordsOf(ctx, value ?? null);
  saveChecked(saveHost(ctx), { verb: op, rows, allOrNone: true, entry: 'statement', matchOn, ...argumentForm(value ?? null) });
  return null;
}

export const databaseStatementClasses = defineNativeClasses({
  name: 'apex-classes/database-statement',
  register(r) {
    r.defineStatementHooks({
      runAs: (ctx, userId, body) => {
        countDml(orgRun(ctx), 0, ctx.loc, true);
        return runAs(orgRun(ctx), userId(), body);
      },
      inAccessMode: (ctx, mode, body) => inMode(orgRun(ctx), mode === 'user' ? 'user' : 'system', body),
    });
    r.defineClass('Database', {
      statics: {
        [STATEMENT]: ['SObject', 'List<SObject>'].flatMap((type) => [
          { params: ['String', type], returns: 'void', impl: statement },
          { params: ['String', type, FIELD], returns: 'void', impl: statement },
        ]),
      },
    });
  },
});
