// List, Set and Map as native classes (docs/explanation/design/language.md). The interpreter reaches
// them only through protocols: for-each calls iterator(), `xs[i]` calls
// get/set, and collection creators call add/put.

import {
  ApexException,
  NotImplementedError,
  boolean,
  definePlugin,
  integer,
  nullPointer,
  formatType,
  sobjectOf,
  sobjectTypeValue,
  string,
  idFromText,
  type ApexObject,
  type ApexType,
  type NativeConstructor,
  type NativeContext,
  type NativeInstanceMethod,
  type Value,
} from '@napex/plugin-api';
import { sortByComparator } from './sort.ts';
import { compareKeys, printOrder } from './collection-order.ts';
import { sortReferences } from './sort-references.ts';
import { HashStore, sameValue } from './collections-store.ts';
import { nullsOf } from './collections-list-size.ts';
import { putRecordsById } from './collections-by-id.ts';
import { deepCloneItems, deepCloneValues } from './collections-deep-clone.ts';

// ---------- Native state ----------

export interface ListState {
  items: Value[];
  mod: number;
}

interface SetState {
  store: HashStore;
  /** Set when this Set is a Map's keySet(): a live view of the Map's keys (collections/021). */
  keysOf?: true; ownChanges?: number; // changes made through this keySet(): a loop over it stops on these, not on the Map's own (collections/121)
  /** The keySet() of a read-only Map: removing throws too. */
  readOnly?: true;
  /** The keySet() of a Map whose changes are not recorded: removing is a gap, named by this text. */
  unrecordedWrites?: string;
}

interface MapState {
  store: HashStore;
  /** getPopulatedFieldsAsMap(): changes throw (case sobjects/051). */
  readOnly?: true;
  /** A custom setting's getAll(): put and remove throw, clear does not (case settings/012). */
  clearable?: true;
  /** A Map whose put, remove and clear the org's behaviour is not recorded for (Schema.getGlobalDescribe()): changing it is a gap named by this text. */
  unrecordedWrites?: string;
  /** A describe's getMap(): String keys compare ignoring case (case describe/012). */
  fold?: true;
  /**
   * putAll(List) stored a record with a null Id: the org counts the entry, but containsKey(null) is false and get(null)
   * null until keySet() or values() runs, or put(null, x) is called (cases collections/043, 100, 101).
   */
  nullKeyHidden?: true;
}

/** The key as this Map compares it. */
function foldKey(s: MapState, k: Value): Value {
  return s.fold && k?.t === 'String' ? string(k.v.toLowerCase()) : k;
}

/**
 * A Map of Strings that compare ignoring case, as a describe's getMap() is (case describe/012), and read-only. With
 * `unrecordedWrites` the Map is not known to be read-only: a change is a NotImplementedError naming it.
 */
export function foldedMap(ctx: NativeContext, keyType: ApexType, valueType: ApexType, entries: [Value, Value][], unrecordedWrites?: string): Value {
  const store = new HashStore();
  for (const [k, v] of entries) store.put(ctx, k, v);
  const state: MapState = unrecordedWrites ? { store, fold: true, unrecordedWrites } : { store, readOnly: true, fold: true };
  return ctx.newObject({ name: 'Map', args: [keyType, valueType] }, state);
}

/** A Map that may not be changed, as SObject.getPopulatedFieldsAsMap() returns (case sobjects/051). */
export function readOnlyMap(ctx: NativeContext, keyType: ApexType, valueType: ApexType, entries: [Value, Value][], clearable = false): Value {
  const store = new HashStore();
  for (const [k, v] of entries) store.put(ctx, k, v);
  return ctx.newObject({ name: 'Map', args: [keyType, valueType] }, { store, readOnly: true, ...(clearable ? { clearable: true as const } : {}) } satisfies MapState);
}

/** The Map's state, for a change: a read-only Map throws without a line, as a keySet() does (sobjects/051). */
function writableMap(v: Value): MapState {
  const s = mapState(v);
  if (s.unrecordedWrites) throw unrecordedWrites(s.unrecordedWrites);
  if (s.readOnly) throw readOnlyCollection();
  return s;
}

/** A shallow copy of a List, Set or Map, with the same type (case sobjects/052). */
function cloneCollection(ctx: NativeContext, self: Value): Value {
  const obj = (self as { t: 'Ref'; v: ApexObject }).v;
  if (isA(self, 'List')) return ctx.newObject(obj.type, { items: [...listState(self).items], mod: 0 } satisfies ListState);
  const store = new HashStore();
  if (isA(self, 'Set')) {
    for (const e of setState(self).store.entries()) store.put(ctx, e.key, null);
    return ctx.newObject(obj.type, { store } satisfies SetState);
  }
  const from = mapState(self);
  for (const e of from.store.entries()) store.put(ctx, e.key, e.value);
  // A describe's Map goes on comparing its keys ignoring case (case describe/244).
  return ctx.newObject(obj.type, { store, ...(from.fold && { fold: true as const }) } satisfies MapState);
}

/** What an Iterator object holds: the protocol for-each drives. */
interface IteratorState {
  hasNext(): boolean;
  next(): Value;
}

function stateOf<T>(v: Value): T {
  if (v === null) throw nullPointer();
  if (v.t !== 'Ref') throw new Error(`native collection method called on ${v.t}`);
  return v.v.native as T;
}

const listState = (v: Value) => stateOf<ListState>(v);
const setState = (v: Value) => stateOf<SetState>(v);
const mapState = (v: Value) => stateOf<MapState>(v);

const isA = (v: Value, name: 'List' | 'Set' | 'Map'): v is { t: 'Ref'; v: ApexObject } => v?.t === 'Ref' && v.v.type.name === name;

const OBJECT: ApexType = { name: 'Object', args: [] };
const typeArg = (self: Value, i: number): ApexType => (self?.t === 'Ref' ? self.v.type.args[i] : undefined) ?? OBJECT;

/** Elements of a List or Set argument, in iteration order. */
function elements(v: Value): Value[] {
  if (v === null) throw nullPointer();
  if (isA(v, 'List')) return [...listState(v).items];
  if (isA(v, 'Set')) return setState(v).store.entries().map((e) => e.key);
  throw new Error(`expected a List or Set, got ${v.t}`);
}

function index(v: Value): number {
  if (v === null) throw nullPointer();
  if (v.t !== 'Integer') throw new Error(`list index must be an Integer, got ${v.t}`);
  return v.v;
}

/** Observed in cases collections/004-007, for reads, writes, negative indexes and remove. */
function checkBounds(i: number, size: number): void {
  if (i < 0 || i >= size) throw new ApexException('System.ListException', `List index out of bounds: ${i}`);
}

const modified = () => uncatchableFinal('Cannot modify a collection while it is being iterated.');

function uncatchableFinal(message: string, loc?: null): ApexException {
  const e = new ApexException('System.FinalException', message, loc);
  e.uncatchable = true;
  return e;
}

function unrecordedWrites(what: string): NotImplementedError {
  return new NotImplementedError(`changing ${what}, which no recording shows`);
}

/** Reported without a line (sobjects/051); no catch clause catches it (cases metadata/011-013). */
function readOnlyCollection(): ApexException {
  return uncatchableFinal('Collection is read-only', null);
}

function newIterator(ctx: NativeContext, elementType: ApexType, state: IteratorState): Value {
  return ctx.newObject({ name: 'Iterator', args: [elementType] }, state);
}

/**
 * Iterates a snapshot; any step after a structural change throws, the add or
 * remove itself succeeds (collections/009, 026, 027). Unlike Java, removing so
 * that the loop would end early still throws (027).
 */
function iterate(items: Value[], mod: () => number): IteratorState {
  const expected = mod();
  let cursor = 0;
  const check = () => {
    if (mod() !== expected) throw modified();
  };
  return {
    hasNext: () => (check(), cursor < items.length),
    next: () => {
      check();
      if (cursor >= items.length) throw new ApexException('System.NoSuchElementException', 'Iterator has no more elements.');
      return items[cursor++]!;
    },
  };
}

const listIterator = (s: ListState) => iterate([...s.items], () => s.mod);
const storeIterator = (s: SetState) => iterate(s.store.entries().map((e) => e.key), () => (s.keysOf ? (s.ownChanges ?? 0) : s.store.mod));

// ---------- Debug format ----------

// ---------- Classes ----------

type Methods = Record<string, NativeInstanceMethod | NativeInstanceMethod[]>;

const shared = (kind: 'List' | 'Set' | 'Map'): Methods => ({
  size: { params: [], returns: 'Integer', impl: (_, self) => integer(size(self, kind)) },
  isEmpty: { params: [], returns: 'Boolean', impl: (_, self) => boolean(size(self, kind) === 0) },
});

function size(self: Value, kind: 'List' | 'Set' | 'Map'): number {
  return kind === 'List' ? listState(self).items.length : (kind === 'Set' ? setState(self) : mapState(self)).store.size;
}

const listConstructors: NativeConstructor[] = [
  { params: [], impl: (_, self) => void (self.native = { items: [], mod: 0 } satisfies ListState) },
  { params: ['List<T>'], impl: (_, self, [src]) => void (self.native = { items: elements(src!), mod: 0 } satisfies ListState) },
  { params: ['Set<T>'], impl: (_, self, [src]) => void (self.native = { items: elements(src!), mod: 0 } satisfies ListState) },
  { params: ['Integer'], impl: (_, self, [n]) => void (self.native = { items: nullsOf(n), mod: 0 } satisfies ListState) },
];

/** The SObject type of a value, as the org's list of that SObject type checks a store against (types/038). */
function storedType(ctx: NativeContext, x: Value): string | undefined {
  const state = x?.t === 'Ref' ? sobjectOf(x.v) : undefined;
  return state && ctx.sobject(state.describe.name) ? state.describe.name : undefined;
}

/** A List of one SObject type refuses an SObject of another, even through a List<SObject> variable (types/038). */
function checkStore(ctx: NativeContext, self: Value, items: Value[], what: () => string): void {
  const t = typeArg(self, 0);
  if (t.args.length || t.name.toLowerCase() === 'sobject' || !ctx.sobject(t.name)) return;
  const want = ctx.sobject(t.name)!.name.toLowerCase();
  if (items.some((x) => { const got = storedType(ctx, x); return got !== undefined && got.toLowerCase() !== want; })) {
    throw new ApexException('System.TypeException', `Collection store exception ${what()} to ${formatTight(self)}`);
  }
}

const formatTight = (v: Value): string => formatTightType(v?.t === 'Ref' ? v.v.type : OBJECT);
function formatTightType(t: ApexType): string {
  return t.args.length ? `${t.name}<${t.args.map(formatTightType).join(',')}>` : t.name;
}

function addAllToList(ctx: NativeContext, self: Value, src: Value): void {
  const s = listState(self);
  const items = elements(src);
  checkStore(ctx, self, items, () => `adding all ${formatTight(src)}`);
  s.items.push(...items);
  s.mod++;
}

/** List.deepClone: each SObject cloned deep, with the given flags (case sobjects/052). */
function deepCloneList(ctx: NativeContext, self: Value, flags: Value[]): Value {
  const obj = (self as { t: 'Ref'; v: ApexObject }).v;
  const items = deepCloneItems(ctx, listState(self).items, flags);
  return ctx.newObject(obj.type, { items, mod: 0 } satisfies ListState);
}

const listMethods: Methods = {
  ...shared('List'),
  // The element type's, or null for List<SObject> (case objects/030).
  getSObjectType: { params: [], returns: 'Schema.SObjectType', impl: (ctx, self) => {
      const t = typeArg(self, 0);
      return ctx.sobject(t.name) ? sobjectTypeValue(ctx.sobject(t.name)!.name) : null;
    } },
  clone: { params: [], returns: 'List<T>', impl: (ctx, self) => cloneCollection(ctx, self) },
  deepClone: [
    { params: [], returns: 'List<T>', impl: (ctx, self) => deepCloneList(ctx, self, []) },
    { params: ['Boolean'], returns: 'List<T>', impl: (ctx, self, a) => deepCloneList(ctx, self, a) },
    { params: ['Boolean', 'Boolean'], returns: 'List<T>', impl: (ctx, self, a) => deepCloneList(ctx, self, a) },
    { params: ['Boolean', 'Boolean', 'Boolean'], returns: 'List<T>', impl: (ctx, self, a) => deepCloneList(ctx, self, a) },
  ],
  add: [
    {
      params: ['T'],
      returns: 'void',
      impl: (ctx, self, [x]) => {
        const s = listState(self);
        checkStore(ctx, self, [x!], () => `adding ${storedType(ctx, x!)}`);
        s.items.push(x!);
        s.mod++;
      },
    },
    {
      params: ['Integer', 'T'],
      returns: 'void',
      impl: (ctx, self, [i, x]) => {
        const s = listState(self);
        const at = index(i!);
        checkStore(ctx, self, [x!], () => `adding ${storedType(ctx, x!)}`);
        // Inserting at size() is out of bounds too (collections/024).
        checkBounds(at, s.items.length);
        s.items.splice(at, 0, x!);
        s.mod++;
      },
    },
  ],
  addAll: [
    { params: ['List<T>'], returns: 'void', impl: (ctx, self, [src]) => addAllToList(ctx, self, src!) },
    { params: ['Set<T>'], returns: 'void', impl: (ctx, self, [src]) => addAllToList(ctx, self, src!) },
  ],
  get: {
    params: ['Integer'],
    returns: 'T',
    impl: (_, self, [i]) => {
      const { items } = listState(self);
      const at = index(i!);
      checkBounds(at, items.length);
      return items[at]!;
    },
  },
  set: {
    params: ['Integer', 'T'],
    returns: 'void',
    impl: (_, self, [i, x]) => {
      const { items } = listState(self);
      const at = index(i!);
      checkBounds(at, items.length);
      items[at] = x!;
    },
  },
  contains: { params: ['T'], returns: 'Boolean', impl: (ctx, self, [x]) => boolean(listState(self).items.some((e) => sameValue(ctx, x!, e))) },
  indexOf: { params: ['T'], returns: 'Integer', impl: (ctx, self, [x]) => integer(listState(self).items.findIndex((e) => sameValue(ctx, x!, e))) },
  remove: {
    params: ['Integer'],
    returns: 'T',
    impl: (_, self, [i]) => {
      const s = listState(self);
      const at = index(i!);
      checkBounds(at, s.items.length);
      s.mod++;
      return s.items.splice(at, 1)[0]!;
    },
  },
  clear: {
    params: [],
    returns: 'void',
    impl: (_, self) => {
      const s = listState(self);
      s.items.length = 0;
      s.mod++;
    },
  },
  iterator: { params: [], returns: 'Iterator<T>', impl: (ctx, self) => newIterator(ctx, typeArg(self, 0), listIterator(listState(self))) },
  // Strings by UTF-16 code unit, as String.compareTo; numbers by value; nulls first. Other element types are not done yet.
  sort: [
    {
      params: ['Comparator<T>'],
      returns: 'void',
      impl: (ctx, self, [cmp]) => {
        const s = listState(self);
        sortByComparator(ctx, s.items, cmp ?? null);
        s.mod++;
      },
    },
    {
    params: [],
    returns: 'void',
    impl: (ctx, self) => {
      const s = listState(self);
      // Refs: SObjects, Comparable objects, and the error for the rest (cases objects/030, version/004, collections/042).
      if (sortReferences(ctx, s.items)) {
        s.mod++;
        return;
      }
      const tags = new Set(s.items.flatMap((x) => (x === null ? [] : [x.t])));
      // Mixed types stay in place, whatever the order (collections/106).
      if (tags.size > 1) {
        s.mod++;
        return;
      }
      if (tags.size && ![...tags].every((t) => ['Integer', 'Long', 'Double', 'String', 'Decimal', 'Boolean'].includes(t))) {
        throw new NotImplementedError(`List.sort() of ${[...tags].join(', ')} values`, ctx.loc);
      }
      const key = (x: Value) => (x === null ? 0 : x.v as string | number | bigint | boolean);
      const decimals = [...tags][0] === 'Decimal';
      if (decimals) {
        s.items.sort(compareKeys);
        s.mod++;
        return;
      }
      s.items.sort((a, b) => (a === null ? (b === null ? 0 : -1) : b === null ? 1 : key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
      s.mod++;
    },
  },
  ],
  equals: {
    params: ['Object'],
    returns: 'Boolean',
    impl: (ctx, self, [other]) => {
      if (!isA(other!, 'List')) return boolean(false);
      const a = listState(self).items;
      const b = listState(other!).items;
      return boolean(a.length === b.length && a.every((x, i) => sameValue(ctx, x, b[i]!)));
    },
  },
  hashCode: {
    params: [],
    returns: 'Integer',
    impl: (ctx, self) => integer(listState(self).items.reduce<number>((h, x) => (Math.imul(31, h) + ctx.hashCode(x)) | 0, 1)),
  },
  toString: { params: [], returns: 'String', impl: (ctx: NativeContext, self: Value) => string(listText(ctx, listState(self).items)) },
};

const setConstructors: NativeConstructor[] = [
  { params: [], impl: (_, self) => void (self.native = { store: new HashStore() } satisfies SetState) },
  { params: ['List<T>'], impl: (ctx, self, [src]) => void (self.native = { store: storeOf(ctx, setSource(self, elements(src!))) } satisfies SetState) },
  { params: ['Set<T>'], impl: (ctx, self, [src]) => void (self.native = { store: storeOf(ctx, elements(src!)) } satisfies SetState) },
];

/** A Set<Id> built from texts holds their 18-character Ids, and refuses one that is no Id (case types/151). */
function setSource(self: ApexObject, items: Value[]): Value[] {
  if (self.type.args[0]?.name !== 'Id') return items;
  return items.map((v) => (v?.t === 'String' ? string(idFromText(v.v)) : v));
}

function storeOf(ctx: NativeContext, keys: Value[]): HashStore {
  const store = new HashStore();
  for (const k of keys) store.put(ctx, k, null);
  return store;
}

/** A Set for removing from: the keySet() of a read-only Map is read-only too (case sobjects/051). */
function writableSet(v: Value): SetState {
  const s = setState(v);
  if (s.unrecordedWrites) throw unrecordedWrites(s.unrecordedWrites);
  if (s.readOnly) throw readOnlyCollection();
  if (s.keysOf) s.ownChanges = (s.ownChanges ?? 0) + 1;
  return s;
}

/** Adds to a Set; returns whether the Set changed. */
function addToSet(ctx: NativeContext, self: Value, keys: Value[]): boolean {
  const s = setState(self);
  // The org reports this one without a line: "External entry point" (collections/028).
  if (s.keysOf) throw readOnlyCollection();
  let changed = false;
  for (const k of keys) if (s.store.put(ctx, k, null) === undefined) changed = true;
  return changed;
}

function filterSet(ctx: NativeContext, self: Value, source: Value, retain: boolean): boolean {
  if (source === null) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
  const s = writableSet(self);
  const selected = storeOf(ctx, elements(source));
  let changed = false;
  for (const e of s.store.entries()) {
    if (!!selected.find(ctx, e.key) !== retain) {
      s.store.remove(ctx, e.key);
      changed = true;
    }
  }
  return changed;
}

function containsAllIn(ctx: NativeContext, self: Value, source: Value): boolean {
  if (source === null) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
  const { store } = setState(self);
  return elements(source).every((k) => !!store.find(ctx, k));
}

const setMethods: Methods = {
  ...shared('Set'),
  add: { params: ['T'], returns: 'Boolean', impl: (ctx, self, [x]) => boolean(addToSet(ctx, self, [x!])) },
  addAll: [
    { params: ['List<T>'], returns: 'Boolean', impl: (ctx, self, [src]) => boolean(addToSet(ctx, self, elements(src!))) },
    { params: ['Set<T>'], returns: 'Boolean', impl: (ctx, self, [src]) => boolean(addToSet(ctx, self, elements(src!))) },
  ],
  contains: { params: ['T'], returns: 'Boolean', impl: (ctx, self, [x]) => boolean(!!setState(self).store.find(ctx, x!)) },
  // Keeps the elements that are also in the argument; true if any went (case collections/033).
  retainAll: [
    { params: ['List<T>'], returns: 'Boolean', impl: (ctx, self, [src]) => boolean(filterSet(ctx, self, src ?? null, true)) },
    { params: ['Set<T>'], returns: 'Boolean', impl: (ctx, self, [src]) => boolean(filterSet(ctx, self, src ?? null, true)) },
  ],
  removeAll: [
    { params: ['List<T>'], returns: 'Boolean', impl: (ctx, self, [src]) => boolean(filterSet(ctx, self, src ?? null, false)) },
    { params: ['Set<T>'], returns: 'Boolean', impl: (ctx, self, [src]) => boolean(filterSet(ctx, self, src ?? null, false)) },
  ],
  // True if every element of the argument is in the Set (cases collections/040, 041).
  containsAll: [
    { params: ['List<T>'], returns: 'Boolean', impl: (ctx, self, [src]) => boolean(containsAllIn(ctx, self, src ?? null)) },
    { params: ['Set<T>'], returns: 'Boolean', impl: (ctx, self, [src]) => boolean(containsAllIn(ctx, self, src ?? null)) },
  ],
  clone: { params: [], returns: 'Set<T>', impl: (ctx, self) => cloneCollection(ctx, self) },
  remove: { params: ['T'], returns: 'Boolean', impl: (ctx, self, [x]) => boolean(!!writableSet(self).store.remove(ctx, x!)) },
  clear: { params: [], returns: 'void', impl: (_, self) => writableSet(self).store.clear() },
  iterator: { params: [], returns: 'Iterator<T>', impl: (ctx, self) => newIterator(ctx, typeArg(self, 0), storeIterator(setState(self))) },
  equals: {
    params: ['Object'],
    returns: 'Boolean',
    impl: (ctx, self, [other]) => {
      if (!isA(other!, 'Set')) return boolean(false);
      const a = setState(self).store;
      const b = setState(other!).store;
      return boolean(a.size === b.size && a.entries().every((e) => !!b.find(ctx, e.key)));
    },
  },
  hashCode: {
    params: [],
    returns: 'Integer',
    impl: (ctx, self) => integer(setState(self).store.entries().reduce<number>((h, e) => (h + ctx.hashCode(e.key)) | 0, 0)),
  },
  toString: {
    params: [],
    returns: 'String',
    impl: (ctx: NativeContext, self: Value) => {
      const keys = printOrder(setState(self).store.entries(), (e) => e.key);
      return string(`{${keys.map((e) => ctx.toString(e.key)).join(', ')}}`);
    },
  },
};

const mapConstructors: NativeConstructor[] = [
  { params: [], impl: (_, self) => void (self.native = { store: new HashStore() } satisfies MapState) },
  {
    params: ['Map<K,V>'],
    impl: (ctx, self, [src]) => {
      const store = new HashStore();
      const from = mapState(src!);
      for (const e of from.store.entries()) store.put(ctx, e.key, e.value);
      self.native = { store, ...(from.fold && { fold: true as const }) } satisfies MapState;
    },
  },
  // new Map<Id, X>(List<X>): keyed by each record's Id (cases collections/035-037). Map<String, X> keys by the Id read as text,
  // and an aggregate row's Id is its column aliased Id (cases collections/110-113).
  {
    params: ['List<V>'],
    impl: (ctx, self, [src]) => {
      if (self.type.args[0]?.name !== 'Id' && self.type.args[0]?.name !== 'String') throw new NotImplementedError(`new ${formatType(self.type)}(List)`, ctx.loc);
      const store = new HashStore();
      elements(src ?? null).forEach((rec, i) => {
        const state = rec?.t === 'Ref' ? sobjectOf(rec.v) : undefined;
        if (!state) throw new ApexException('System.ListException', `Null row at index: ${i}`);
        const id = state.fields.get('id')?.value ?? (state.eventId === undefined ? null : string(state.eventId));
        if (id === null) throw new ApexException('System.ListException', `Row with null Id at index: ${i}`);
        if (store.find(ctx, id)) throw new ApexException('System.ListException', `Row with duplicate Id at index: ${i}`);
        store.put(ctx, id, rec);
      });
      self.native = { store } satisfies MapState;
    },
  },
];

const mapMethods: Methods = {
  ...shared('Map'),
  deepClone: { params: [], returns: 'Map<K,V>', impl: (ctx, self) => ctx.newObject((self as { t: 'Ref'; v: ApexObject }).v.type, { store: deepCloneValues(ctx, mapState(self).store) } satisfies MapState) },
  put: { params: ['K', 'V'], returns: 'V', impl: (ctx, self, [k, v]) => (k === null && delete mapState(self).nullKeyHidden, writableMap(self).store.put(ctx, k!, v!) ?? null) },
  // Adds every entry of the argument, replacing equal keys (cases collections/038, 039).
  putAll: [
    {
      params: ['Map<K,V>'],
      returns: 'void',
      impl: (ctx, self, [src]) => {
        if (src === null || src === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
        const target = writableMap(self).store;
        for (const e of mapState(src).store.entries()) target.put(ctx, e.key, e.value);
      },
    },
    // Map<Id, X>.putAll(List<X>): keyed by each record's Id (case collections/043).
    {
      params: ['List<V>'],
      returns: 'void',
      impl: (ctx, self, [src]) => {
        if (typeArg(self, 0).name !== 'Id') throw new NotImplementedError(`Map<${typeArg(self, 0).name}, X>.putAll(List)`, ctx.loc);
        if (putRecordsById(ctx, writableMap(self).store, elements(src!))) mapState(self).nullKeyHidden = true;
      },
    },
  ],
  clone: { params: [], returns: 'Map<K,V>', impl: (ctx, self) => cloneCollection(ctx, self) },
  get: { params: ['K'], returns: 'V', impl: (ctx, self, [k]) => (k === null && mapState(self).nullKeyHidden ? null : (mapState(self).store.find(ctx, foldKey(mapState(self), k!))?.value ?? null)) },
  containsKey: { params: ['K'], returns: 'Boolean', impl: (ctx, self, [k]) => boolean(!(k === null && mapState(self).nullKeyHidden) && !!mapState(self).store.find(ctx, foldKey(mapState(self), k!))) },
  remove: { params: ['K'], returns: 'V', impl: (ctx, self, [k]) => writableMap(self).store.remove(ctx, k!)?.value ?? null },
  clear: { params: [], returns: 'void', impl: (_, self) => (mapState(self).clearable ? mapState(self) : writableMap(self)).store.clear() },
  keySet: {
    params: [],
    returns: 'Set<K>',
    impl: (ctx, self) =>
      ctx.newObject({ name: 'Set', args: [typeArg(self, 0)] }, { store: (delete mapState(self).nullKeyHidden, mapState(self).store), keysOf: true, ...(mapState(self).readOnly ? { readOnly: true as const } : {}), ...(mapState(self).unrecordedWrites ? { unrecordedWrites: mapState(self).unrecordedWrites! } : {}) } satisfies SetState),
  },
  /** A copy in insertion order, not a view (collections/012, 025). */
  values: {
    params: [],
    returns: 'List<V>',
    impl: (ctx, self) =>
      ctx.newObject({ name: 'List', args: [typeArg(self, 1)] }, { items: (delete mapState(self).nullKeyHidden, mapState(self).store).entries().map((e) => e.value), mod: 0 } satisfies ListState),
  },
  equals: {
    params: ['Object'],
    returns: 'Boolean',
    impl: (ctx, self, [other]) => {
      if (!isA(other!, 'Map')) return boolean(false);
      const a = mapState(self).store;
      const b = mapState(other!).store;
      return boolean(
        a.size === b.size &&
          a.entries().every((e) => {
            const found = b.find(ctx, e.key);
            return !!found && sameValue(ctx, e.value, found.value);
          }),
      );
    },
  },
  hashCode: {
    params: [],
    returns: 'Integer',
    impl: (ctx, self) => integer(mapState(self).store.entries().reduce<number>((h, e) => (h + (ctx.hashCode(e.key) ^ ctx.hashCode(e.value))) | 0, 0)),
  },
  toString: {
    params: [],
    returns: 'String',
    impl: (ctx: NativeContext, self: Value) => {
      const entries = printOrder(mapState(self).store.entries(), (e) => e.key);
      return string(`{${entries.map((e) => `${ctx.toString(e.key)}=${ctx.toString(e.value)}`).join(', ')}}`);
    },
  },
};

export const collectionsPlugin = definePlugin({
  name: 'stdlib/collections',
  register(r) {
    // Copies for async jobs (NativeContext.copy): a Map's keySet() view becomes a plain Set, as serialization makes it.
    const copyList = (_: NativeContext, self: ApexObject, copy: (v: Value) => Value): ListState => ({ items: (self.native as ListState).items.map(copy), mod: 0 });
    const copyStore = (ctx: NativeContext, self: ApexObject, copy: (v: Value) => Value): HashStore => {
      const store = new HashStore();
      for (const e of (self.native as SetState | MapState).store.entries()) store.put(ctx, copy(e.key), copy(e.value));
      return store;
    };
    // A List is an Iterable (case collections/032); an Iterable's iterator() is the value's own, called on the List itself.
    r.defineClass('Iterable', { namespace: 'System', typeParams: ['T'] });
    r.defineClass('List', { namespace: 'System', typeParams: ['T'], constructors: listConstructors, instance: listMethods, copy: copyList });
    r.defineClass('Set', {
      namespace: 'System',
      typeParams: ['T'],
      constructors: setConstructors,
      instance: setMethods,
      copy: (ctx, self, copy): SetState => ({ store: copyStore(ctx, self, copy) }),
    });
    r.defineClass('Map', {
      namespace: 'System',
      typeParams: ['K', 'V'],
      constructors: mapConstructors,
      instance: mapMethods,
      copy: (ctx, self, copy): MapState => ({ store: copyStore(ctx, self, copy) }),
    });
    r.defineClass('Iterator', {
      namespace: 'System',
      typeParams: ['T'],
      instance: {
        hasNext: { params: [], returns: 'Boolean', impl: (_, self) => boolean(stateOf<IteratorState>(self).hasNext()) },
        next: { params: [], returns: 'T', impl: (_, self) => stateOf<IteratorState>(self).next() },
      },
    });
  },
});

/** A list as text: the org shows the first 10 elements, then `...` (case sobjects/111). */
function listText(ctx: NativeContext, items: readonly Value[]): string {
  const shown = items.slice(0, 10).map((x) => ctx.toString(x));
  if (items.length > 10) shown.push('...');
  return `(${shown.join(', ')})`;
}
