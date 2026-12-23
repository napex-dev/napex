// The DML statements (`insert x;`, `upsert xs Obj.Field;`, `undelete x;`): the one static the interpreter runs every statement through. It reads the statement's arguments and saves; a statement is all or none (docs/explanation/design/data.md, docs/explanation/design/saves.md, cases events/009, 010).

import { NotImplementedError, definePlugin, sobjectFieldOf, type NativeContext, type Value } from '@napex/plugin-api';
import { recordsOf } from './database.ts';
import type { Verb } from './order-of-execution/index.ts';
import { saveChecked } from './save-access.ts';
import { undeleteRows } from './undelete.ts';

/** The name of the static: not a name Apex can write, so a statement is never `Database.insert`. */
export const STATEMENT = '$statement';

const FIELD = 'Schema.SObjectField';

/** Saves the records a statement names: its verb, the records, and for an upsert the field token the rows are matched by. */
function statement(ctx: NativeContext, [verb, value, token]: Value[]): null {
  const op = (verb as { v: string }).v as Verb;
  const matchOn = token === undefined ? undefined : token?.t === 'Ref' ? sobjectFieldOf(token.v) : undefined;
  if (token !== undefined && !matchOn) throw new NotImplementedError('an upsert statement on something that is no SObjectField', ctx.loc);
  const rows = op === 'undelete' ? undeleteRows(ctx, value ?? null) : recordsOf(value ?? null);
  saveChecked(ctx, { verb: op, rows, allOrNone: true, entry: 'statement', matchOn });
  return null;
}

export const databaseStatementPlugin = definePlugin({
  name: 'stdlib/database-statement',
  register(r) {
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
