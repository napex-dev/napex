// Mapper: declarations — units, classes, interfaces, enums, members, parameters, modifiers, type refs.

import { NotImplementedError } from '@napex/apex-model';
import {
  ClassDeclarationContext,
  EnumDeclarationContext,
  InterfaceDeclarationContext,
  ConstructorDeclarationContext,
  FormalParametersContext,
  PropertyDeclarationContext,
  FieldDeclarationContext,
  MethodDeclarationContext,
  ModifierContext,
  TypeRefContext,
} from '@apexdevtools/apex-parser';
import type { ParserRuleContext } from 'antlr4';
import type * as A from '../ast.ts';
import { type MemberLike, type BlockMember, Mapper } from './mapper.ts';
import { mapBlock, mapFieldAsLocal, mapStmt } from './statements.ts';
import { mapExpr } from './expressions.ts';
import { mapTypeRef } from './type-ref.ts';

export function mapUnit(mp: Mapper, members: BlockMember[], ctx: ParserRuleContext): A.AnonymousUnit {
  const methods: A.MethodDecl[] = [];
  const classes: A.ClassDecl[] = [];
  const stmts: A.Stmt[] = [];
  for (const member of members) {
    if (member.statement) {
      stmts.push(mapStmt(mp, member.statement));
      continue;
    }
    const decl = member.decl!;
    const field = decl.fieldDeclaration();
    const method = decl.methodDeclaration();
    const type = mapTypeDecl(mp, decl, member.modifiers);
    if (field) stmts.push(mapFieldAsLocal(mp, field));
    else if (method) methods.push(mapMethod(mp, method, member.modifiers));
    else if (type) classes.push(type);
    else stmts.push(mp.unsupported('property in anonymous Apex', decl));
  }
  const loc = mp.loc(ctx);
  return { kind: 'Anonymous', classes, methods, body: { kind: 'Block', stmts, loc }, loc };
}

export function mapTypeDecl(mp: Mapper,
  ctx: {
    classDeclaration(): ClassDeclarationContext | null;
    interfaceDeclaration(): InterfaceDeclarationContext | null;
    enumDeclaration(): EnumDeclarationContext | null;
  },
  mods: ModifierContext[],
): A.ClassDecl | null {
  const cls = ctx.classDeclaration();
  if (cls) return mapClassDecl(mp, cls, mods);
  const iface = ctx.interfaceDeclaration();
  if (iface) return mapInterfaceDecl(mp, iface, mods);
  const en = ctx.enumDeclaration();
  if (en) return mapEnumDecl(mp, en, mods);
  return null;
}

function mapInterfaceDecl(mp: Mapper, ctx: InterfaceDeclarationContext, mods: ModifierContext[]): A.ClassDecl {
  const decl = mapEmptyClass(mp, 'interface', mp.declared(ctx.id()), mods, ctx);
  decl.implements = mapTypeList(mp, ctx.typeList());
  const second = ctx.typeList()?.typeRef_list()[1];
  if (second) for (const message of ["Expecting '{' but was: ','", "Unexpected token '{'.", "Unexpected token '{'."]) mp.refuse(message, second);
  for (const m of ctx.interfaceBody().interfaceMethodDeclaration_list()) {
    const [modifier] = m.modifier_list();
    if (modifier) mp.refuse(`Expecting '}' but was: '${modifier.annotation() ? '@' : modifier.getText()}'`, modifier);
    decl.methods.push({
      kind: 'Method',
      name: mp.declared(m.id(), undefined, m.typeRef() ?? undefined),
      ...mapModifiers(mp, m.modifier_list()),
      returnType: m.VOID() ? null : mapTypeRef(mp, m.typeRef()),
      params: mapParams(mp, m.formalParameters()),
      body: null,
      nameLine: mp.pos(m.id()).line,
      loc: mp.loc(m),
    });
  }
  return decl;
}

function mapEnumDecl(mp: Mapper, ctx: EnumDeclarationContext, mods: ModifierContext[]): A.ClassDecl {
  const decl = mapEmptyClass(mp, 'enum', mp.declared(ctx.id()), mods, ctx);
  const constants = ctx.enumConstants()?.id_list() ?? [];
  decl.enumConstants = constants.map((id) => ({ name: mp.declared(id, { kind: 'constant', only: constants.length === 1 }), loc: mp.loc(id) }));
  return decl;
}

function mapTypeList(mp: Mapper, ctx: { typeRef_list(): TypeRefContext[] } | null): A.TypeRef[] {
  return ctx ? ctx.typeRef_list().map((t) => mapTypeRef(mp, t)) : [];
}

function mapClassDecl(mp: Mapper, ctx: ClassDeclarationContext, mods: ModifierContext[]): A.ClassDecl {
  const decl = mapEmptyClass(mp, 'class', mp.declared(ctx.id()), mods, ctx);
  const superclass = ctx.typeRef();
  if (superclass) decl.extends = mapTypeRef(mp, superclass);
  decl.implements = mapTypeList(mp, ctx.typeList());
  for (const body of ctx.classBody().classBodyDeclaration_list()) {
    const block = body.block();
    if (block) {
      decl.initializers.push({ kind: 'InitBlock', static: !!body.STATIC(), body: mapBlock(mp, block), loc: mp.loc(body) });
      continue;
    }
    const member = body.memberDeclaration();
    if (member) mapMember(mp, decl, member, body.modifier_list(), body);
  }
  return decl;
}

function mapEmptyClass(mp: Mapper, typeKind: A.ClassDecl['typeKind'], name: string, mods: ModifierContext[], ctx: ParserRuleContext): A.ClassDecl {
  return {
    kind: 'Class',
    typeKind,
    name,
    extends: null,
    implements: [],
    enumConstants: [],
    ...mapModifiers(mp, mods),
    fields: [],
    properties: [],
    constructors: [],
    methods: [],
    initializers: [],
    classes: [],
    unsupported: [],
    loc: mp.loc(ctx),
  };
}

function mapMember(mp: Mapper, decl: A.ClassDecl, member: MemberLike, mods: ModifierContext[], ctx: ParserRuleContext): void {
  const method = member.methodDeclaration();
  const field = member.fieldDeclaration();
  const prop = member.propertyDeclaration();
  const type = mapTypeDecl(mp, member, mods);
  const ctor = 'constructorDeclaration' in member ? member.constructorDeclaration() : null;
  if (method) decl.methods.push(mapMethod(mp, method, mods));
  else if (field) mapField(mp, decl, field, mods);
  else if (prop) decl.properties.push(mapProperty(mp, prop, mods));
  else if (type) decl.classes.push(type);
  else if (ctor) decl.constructors.push(mapConstructorDecl(mp, ctor, mods));
  else decl.unsupported.push(mp.unsupported('class member', ctx));
}

function mapField(mp: Mapper, decl: A.ClassDecl, ctx: FieldDeclarationContext, mods: ModifierContext[]): void {
  const { modifiers, annotations } = mapModifiers(mp, mods);
  const type = mapTypeRef(mp, ctx.typeRef());
  const isStatic = modifiers.includes('static');
  for (const d of ctx.variableDeclarators().variableDeclarator_list()) {
    const name = mp.declared(d.id(), { kind: 'member' }, ctx.typeRef());
    const loc = mp.loc(d);
    decl.fields.push({ kind: 'Field', name, type, modifiers, annotations, loc });
    const init = d.expression();
    if (init) decl.initializers.push({ kind: 'FieldInit', static: isStatic, name, value: mapExpr(mp, init), loc });
  }
}

function mapProperty(mp: Mapper, ctx: PropertyDeclarationContext, mods: ModifierContext[]): A.PropertyDecl {
  let getter: A.Accessor | null = null;
  let setter: A.Accessor | null = null;
  for (const pb of ctx.propertyBlock_list()) {
    const { modifiers } = mapModifiers(mp, pb.modifier_list());
    const acc = pb.getter() ?? pb.setter();
    if (!acc) continue;
    const block = acc.block();
    if (pb.getter() ? getter : setter) refuseRepeatedAccessor(mp, pb, pb.getter() ? 'get' : 'set', !!block);
    const accessor: A.Accessor = { modifiers, body: block ? mapBlock(mp, block) : null, loc: mp.loc(pb) };
    if (pb.getter()) getter = accessor;
    else setter = accessor;
  }
  return {
    kind: 'Property',
    name: mp.declared(ctx.id(), { kind: 'member' }, ctx.typeRef()),
    type: mapTypeRef(mp, ctx.typeRef()),
    ...mapModifiers(mp, mods),
    getter,
    setter,
    nameLine: mp.pos(ctx.id()).line,
    loc: mp.loc(ctx),
  };
}

function refuseRepeatedAccessor(mp: Mapper, ctx: ParserRuleContext, word: string, hasBody: boolean) {
  if (hasBody) throw new NotImplementedError(`a second ${word} accessor with a body`);
  for (const message of [`Missing '}' at '${word}'`, "Unexpected token ';'.", "Unexpected token ';'."]) mp.refuse(message, ctx);
  let top = ctx;
  while (top.parentCtx) top = top.parentCtx as ParserRuleContext;
  mp.refuseAt("Extra '<EOF>', at '}'.", { line: (top.stop ?? ctx.start).line, col: 1 });
}

function mapConstructorDecl(mp: Mapper, ctx: ConstructorDeclarationContext, mods: ModifierContext[]): A.ConstructorDecl {
  return {
    kind: 'Constructor',
    name: ctx.qualifiedName().getText(),
    ...mapModifiers(mp, mods),
    params: mapParams(mp, ctx.formalParameters()),
    body: mapBlock(mp, ctx.block()),
    loc: mp.loc(ctx),
  };
}

function mapParams(mp: Mapper, ctx: FormalParametersContext): A.Param[] {
  const params = ctx.formalParameterList()?.formalParameter_list() ?? [];
  return params.map((p) => ({ name: mp.declared(p.id(), undefined, p.typeRef()), type: mapTypeRef(mp, p.typeRef()), ...writtenModifiers(mp, p.modifier_list()), loc: mp.loc(p) }));
}

function mapMethod(mp: Mapper, ctx: MethodDeclarationContext, mods: ModifierContext[]): A.MethodDecl {
  const block = ctx.block();
  return {
    kind: 'Method',
    name: mp.declared(ctx.id(), { kind: 'member' }, ctx.typeRef() ?? undefined),
    ...mapModifiers(mp, mods),
    returnType: ctx.VOID() ? null : mapTypeRef(mp, ctx.typeRef()),
    params: mapParams(mp, ctx.formalParameters()),
    body: block ? mapBlock(mp, block) : null,
    nameLine: mp.pos(ctx.id()).line,
    loc: mp.loc(ctx),
  };
}

export function writtenModifiers(mp: Mapper, mods: ModifierContext[]) {
  return mods.length ? mapModifiers(mp, mods) : {};
}

function mapModifiers(mp: Mapper, mods: ModifierContext[]) {
  const modifiers: string[] = [];
  const annotations: A.Annotation[] = [];
  for (const m of mods) {
    const ann = m.annotation();
    if (ann) {
      const params: Record<string, string> = {};
      for (const pair of ann.elementValuePairs()?.elementValuePair_list() ?? []) {
        params[pair.id().getText().toLowerCase()] = pair.elementValue().getText().replace(/^'(.*)'$/s, '$1');
      }
      annotations.push({ name: ann.id().getText(), params, loc: mp.loc(ann) });
    }
    else modifiers.push(m.getText().toLowerCase());
  }
  return { modifiers, annotations };
}
