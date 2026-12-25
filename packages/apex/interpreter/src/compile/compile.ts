// Compiling a statement or an expression to closures (docs/explanation/design/language.md).

import type * as A from '@napex/apex-parser';
import { BREAK, CONTINUE, type Code, type Exec, NORMAL } from '../run/run.ts';
import type { Build } from '../program/scope.ts';
import { NotImplementedError, ref, typeValue, boolean } from '@napex/apex-model';
import { assignCode, updateCode } from './compile-assign.ts';
import { binaryCode, testCode, unaryCode } from './compile-operators.ts';
import { block, doWhile, forEach, forStmt, ifStmt, localVar, probedStmt, returnStmt, switchStmt, throwStmt, tryStmt, whileStmt } from './compile-statements.ts';
import { callCode } from './compile-calls.ts';
import { cast, classLiteralType, instanceOf } from '../types/typing.ts';
import { dmlStmt, runAsStmt, soqlCode, soslCode } from './compile-database.ts';
import { dotCode, indexCode, nameCode } from './compile-names.ts';
import { linked } from './compiled.ts';
import { literal } from '../operators/literals.ts';
import { newCode } from './compile-new.ts';
import { pastGaps, skippingGaps } from '../run/past-gap.ts';
import { probedExpr } from '../coverage/probes.ts';

export function compileStmt(b: Build, s: A.Stmt): Exec {
  const run = probedStmt(b, s, stmtRun(b, s));
  return b.census ? skippingGaps(run, s, b) : run;
}

function stmtRun(b: Build, s: A.Stmt): Exec {
  switch (s.kind) {
    case 'Block':
      return block(b, s);
    case 'LocalVar':
      return localVar(b, s);
    case 'ExprStmt': {
      const code = compileExpr(b, s.expr);
      return (rt, f) => (code(rt, f), NORMAL);
    }
    case 'If':
      return ifStmt(b, s);
    case 'While':
      return whileStmt(b, s);
    case 'DoWhile':
      return doWhile(b, s);
    case 'For':
      return forStmt(b, s);
    case 'ForEach':
      return forEach(b, s);
    case 'Return':
      return returnStmt(b, s);
    case 'Break':
      return () => BREAK;
    case 'Continue':
      return () => CONTINUE;
    case 'Try':
      return tryStmt(b, s);
    case 'Throw':
      return throwStmt(b, s);
    case 'Dml':
      return dmlStmt(b, s);
    case 'RunAs':
      return runAsStmt(b, s);
    case 'Switch':
      return switchStmt(b, s);
    case 'Unsupported':
      return () => {
        throw new NotImplementedError(s.feature, s.loc);
      };
  }
}

export function compileExpr(b: Build, e: A.Expr): Code {
  const code = probedExpr(b, e, exprCode(b, e));
  return b.census ? pastGaps(code, e) : code;
}

const gapCode = (feature: string, loc: A.Loc): Code => () => {
  throw new NotImplementedError(feature, loc);
};

function exprCode(b: Build, e: A.Expr): Code {
  switch (e.kind) {
    case 'Literal': {
      const v = literal(e);
      return () => v;
    }
    case 'Soql':
      return soqlCode(b, e);
    case 'Sosl':
      return soslCode(b, e);
    case 'Name':
      return nameCode(b, e.name, e.loc);
    case 'Dot':
      return dotCode(b, e, false);
    case 'Index':
      return indexCode(b, e);
    case 'This':
      return b.instance ? (_, f) => ref(f.self!) : gapCode('this outside an instance', e.loc);
    case 'Super':
      return gapCode('super outside a method call', e.loc);
    case 'New':
      return newCode(b, e);
    case 'CtorCall':
      return gapCode(`${e.which}() outside the first statement of a constructor`, e.loc);
    case 'Call':
      return callCode(b, e, false);
    case 'Binary':
      return binaryCode(b, e);
    case 'Unary':
      return unaryCode(b, e);
    case 'Update':
      return updateCode(b, e);
    case 'Assign':
      return assignCode(b, e);
    case 'Conditional': {
      const [cond, then, otherwise] = [testCode(b, e.cond, e.loc), compileExpr(b, e.then), compileExpr(b, e.else)];
      return (rt, f) => (cond(rt, f) ? then(rt, f) : otherwise(rt, f));
    }
    case 'Cast': {
      const value = compileExpr(b, e.value);
      return (rt, f) => {
        const v = value(rt, f);
        rt.at(e.loc);
        return cast(rt.program, e, v, f.owner, b, rt.scriptFrame);
      };
    }
    case 'InstanceOf': {
      const value = compileExpr(b, e.value);
      return (rt, f) => {
        const v = value(rt, f);
        rt.at(e.loc);
        return boolean(instanceOf(rt.program, e, v, f.owner));
      };
    }
    case 'TypeLiteral': {
      const type = linked(b, (program, owner) => classLiteralType(program, e.type, owner));
      return (rt, f) => {
        rt.at(e.loc);
        return typeValue(type(rt, f));
      };
    }
    case 'Unsupported':
      return gapCode(e.feature, e.loc);
  }
}
