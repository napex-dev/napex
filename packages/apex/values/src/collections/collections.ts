// List, Set and Map as native classes; the interpreter reaches them only through protocols such as iterator, get, set, add and put (docs/explanation/design/language.md).
import {
  ApexException,
  NotImplementedError,
  boolean,
  defineNativeClasses,
  integer,
  nullPointer,
  formatType,
  sobjectOf,
  string,
  spelledOut,
  idFromText,
  toId,
  idsBesideTexts,
  readAsIds,
  asString,
  temporalOf,
  type ApexObject,
  type ApexType,
  type NativeConstructor,
  type NativeContext,
  type NativeInstanceMethod,
  type Value,
  HEAP_BYTES,
} from '@napex/apex-model';
import { sortByComparator } from './sort.ts';
import { printOrder, sortKeys } from './collection-order.ts';
import { sortReferences } from './sort-references.ts';
import { HashStore, sameValue } from './collections-store.ts';
import { nullsOf } from './collections-list-size.ts';
import { putRecordsById, putRecordsByIdText } from './collections-by-id.ts';
import { deepCloneItems, deepCloneValues } from './collections-deep-clone.ts';

export interface ListState {
  items: Value[];
  mod: number;
}

interface SetState {
  store: HashStore;
  keysOf?: true; ownChanges?: number;
  readOnly?: true;
  unrecordedWrites?: string;
}

interface MapState {
  store: HashStore;
  readOnly?: true;
  clearable?: true;
  unrecordedWrites?: string;
  fold?: true;
  nullKeyHidden?: true;
}

function foldKey(s: MapState, k: Value): Value {
  return s.fold && k?.t === 'String' ? string(k.v.toLowerCase()) : k;
}

export function foldedMap(ctx: NativeContext, keyType: ApexType, valueType: ApexType, entries: [Value, Value][], unrecordedWrites?: string): Value {
  const store = new HashStore();
  for (const [k, v] of entries) store.put(ctx, k, v);
  const state: MapState = unrecordedWrites ? { store, fold: true, unrecordedWrites } : { store, readOnly: true, fold: true };
  return ctx.newObject({ name: 'Map', args: [keyType, valueType] }, state);
}

export function readOnlyMap(ctx: NativeContext, keyType: ApexType, valueType: ApexType, entries: [Value, Value][], clearable = false): Value {
  const store = new HashStore();
  for (const [k, v] of entries) store.put(ctx, k, v);
  return ctx.newObject({ name: 'Map', args: [keyType, valueType] }, { store, readOnly: true, ...(clearable ? { clearable: true as const } : {}) } satisfies MapState);
}

function writableMap(v: Value): MapState {
  const s = mapState(v);
  if (s.unrecordedWrites) throw unrecordedWrites(s.unrecordedWrites);
  if (s.readOnly) throw readOnlyCollection();
  return s;
}

const boxing = (self: ApexObject, v: Value): number => (v?.t === 'Decimal' && self.type.args.at(-1)?.name === 'Object' ? HEAP_BYTES.boxedDecimal : 0);

function listSize(self: ApexObject, held: (v: Value) => void): number {
  const { items } = self.native as ListState;
  let boxed = 0;
  for (const item of items) {
    held(item);
    boxed += boxing(self, item);
  }
  return HEAP_BYTES.object + items.length * HEAP_BYTES.reference + boxed;
}

const storeSize = (entry: number) => (self: ApexObject, held: (v: Value) => void): number => {
  const { store } = self.native as SetState | MapState;
  let boxed = 0;
  store.visit((e) => {
    held(e.key);
    held(e.value);
    boxed += boxing(self, e.value);
  });
  return HEAP_BYTES.object + store.size * entry + boxed;
};

function cloneCollection(ctx: NativeContext, self: Value): Value {
  const obj = (self as { t: 'Ref'; v: ApexObject }).v;
  ctx.allocate(isA(self, 'List') ? listState(self).items.length * HEAP_BYTES.reference : setState(self).store.size * 2 * HEAP_BYTES.reference);
  if (isA(self, 'List')) return ctx.newObject(obj.type, { items: [...listState(self).items], mod: 0 } satisfies ListState);
  const store = new HashStore();
  if (isA(self, 'Set')) {
    for (const e of setState(self).store.entries()) store.put(ctx, e.key, null);
    return ctx.newObject(obj.type, { store } satisfies SetState);
  }
  const from = mapState(self);
  for (const e of from.store.entries()) store.put(ctx, e.key, e.value);
  return ctx.newObject(obj.type, { store, ...(from.fold && { fold: true as const }) } satisfies MapState);
}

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

export function itemsOf(v: Value): readonly Value[] | undefined {
  if (isA(v, 'List')) return listState(v).items;
  return isA(v, 'Set') ? setState(v).store.entries().map((e) => e.key) : undefined;
}

export const mapEntriesOf = (v: Value): [Value, Value][] | undefined =>
  isA(v, 'Map') ? mapState(v).store.entries().map((e) => [e.key, e.value]) : undefined;

const OBJECT: ApexType = { name: 'Object', args: [] };

export function spellOutIds(v: Value): void {
  if (isA(v, 'List')) {
    const { items } = listState(v);
    for (const [i, item] of items.entries()) items[i] = spelledOut(item);
  } else if (isA(v, 'Set')) setState(v).store.visit((e) => void (e.key = spelledOut(e.key)));
}

export function spelledItemsOf(v: Value): readonly Value[] | undefined {
  spellOutIds(v);
  return itemsOf(v);
}

const typeArg = (self: Value, i: number): ApexType => (self?.t === 'Ref' ? self.v.type.args[i] : undefined) ?? OBJECT;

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

function readOnlyCollection(): ApexException {
  return Object.assign(uncatchableFinal('Collection is read-only', null), { noApexFrame: true });
}

function newIterator(ctx: NativeContext, elementType: ApexType, state: IteratorState): Value {
  return ctx.newObject({ name: 'Iterator', args: [elementType] }, state);
}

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
      if (cursor >= items.length) throw new ApexException('System.NoSuchElementException', 'Iterator has no more elements');
      return items[cursor++]!;
    },
  };
}

const listIterator = (s: ListState) => ({ ...iterate([...s.items], () => s.mod), over: 'List' });
const storeIterator = (s: SetState) => ({ ...iterate(s.store.entries().map((e) => e.key), () => (s.keysOf ? (s.ownChanges ?? 0) : s.store.mod)), over: 'Set' });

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

const storedType = (x: Value): string | undefined => (x?.t === 'Ref' ? sobjectOf(x.v)?.describe.name : undefined);

function checkStore(ctx: NativeContext, self: Value, items: Value[], what: () => string): void {
  const t = typeArg(self, 0);
  if (t.args.length) return;
  const own = t.name.toLowerCase();
  const typeStored = own === 'integer' || own === 'long' ? (x: Value) => (x === null ? undefined : x.t) : storedType;
  if (items.some((x) => { const got = typeStored(x); return got !== undefined && got.toLowerCase() !== own && !ctx.instanceOf(x, t.name); })) {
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
  ctx.allocate(items.length * HEAP_BYTES.reference);
  s.mod++;
}

function deepCloneList(ctx: NativeContext, self: Value, flags: Value[]): Value {
  const obj = (self as { t: 'Ref'; v: ApexObject }).v;
  const items = deepCloneItems(ctx, listState(self).items, flags);
  return ctx.newObject(obj.type, { items, mod: 0 } satisfies ListState);
}

function listedAs(ctx: NativeContext, element: Value, searched: Value): boolean {
  if (element === null) return searched === null;
  if (searched === null) return ctx.systemEquals(element, searched);
  if (element.t !== searched.t) return ctx.equalsMethod(element, searched) ?? false;
  const [one, other] = [temporalOf(element), temporalOf(searched)];
  return (!one || !other || one.kind === other.kind) && sameValue(ctx, element, searched);
}

const listMethods: Methods = {
  ...shared('List'),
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
        checkStore(ctx, self, [x!], () => `adding ${storedType(x!) ?? x!.t}`);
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
        checkStore(ctx, self, [x!], () => `adding ${storedType(x!) ?? x!.t}`);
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
    impl: (ctx, self, [i, x]) => {
      const { items } = listState(self);
      const at = index(i!);
      checkBounds(at, items.length);
      checkStore(ctx, self, [x!], () => `adding ${storedType(x!) ?? x!.t}`);
      items[at] = x!;
    },
  },
  contains: { params: ['T'], takesTextAsWritten: true, returns: 'Boolean', impl: (ctx, self, [x]) => boolean(listState(self).items.some((e) => listedAs(ctx, e, x!))) },
  indexOf: { params: ['T'], takesTextAsWritten: true, returns: 'Integer', impl: (ctx, self, [x]) => integer(listState(self).items.findIndex((e) => listedAs(ctx, e, x!))) },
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
      if (sortReferences(ctx, s.items)) {
        s.mod++;
        return;
      }
      const tags = new Set(s.items.flatMap((x) => (x === null ? [] : [x.t])));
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
        sortKeys(s.items);
        s.mod++;
        return;
      }
      const unordered = (x: Value) => Number(x?.t === 'Double' && Number.isNaN(x.v));
      s.items.sort((a, b) => (a === null ? (b === null ? 0 : -1) : b === null ? 1 : unordered(a) - unordered(b) || (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0)));
      s.mod++;
    },
  },
  ],
  equals: {
    params: ['Object'],
    returns: 'Boolean',
    impl: (ctx, self, [other]) => {
      if (!isA(other!, 'List')) return boolean(false);
      spellOutIds(self);
      spellOutIds(other);
      const a = listState(self).items;
      const b = listState(other!).items;
      return boolean(a.length === b.length && a.every((x, i) => sameValue(ctx, x, b[i]!)));
    },
  },
  hashCode: {
    params: [],
    returns: 'Integer',
    impl: (ctx, self) => (spellOutIds(self), integer(listState(self).items.reduce<number>((h, x) => (Math.imul(31, h) + ctx.hashCode(x)) | 0, 1))),
  },
  toString: { params: [], returns: 'String', impl: (ctx: NativeContext, self: Value) => (spellOutIds(self), string(listText(ctx, listState(self).items))) },
};

const setConstructors: NativeConstructor[] = [
  { params: [], impl: (_, self) => void (self.native = { store: new HashStore() } satisfies SetState) },
  { params: ['List<T>'], impl: (ctx, self, [src]) => void (self.native = { store: storeOf(ctx, setSource(self, elements(src!))) } satisfies SetState) },
  { params: ['Set<T>'], impl: (ctx, self, [src]) => void (self.native = { store: storeOf(ctx, elements(src!)) } satisfies SetState) },
];

function setSource(self: ApexObject, items: Value[]): Value[] {
  if (self.type.args[0]?.name !== 'Id') return items;
  return items.map((v) => (v?.t === 'String' ? (v.id ? toId(v) : string(idFromText(v.v))) : v));
}

function storeOf(ctx: NativeContext, keys: Value[]): HashStore {
  const store = new HashStore();
  for (const k of keys) store.put(ctx, k, null);
  return store;
}

function writableSet(v: Value): SetState {
  const s = setState(v);
  if (s.unrecordedWrites) throw unrecordedWrites(s.unrecordedWrites);
  if (s.readOnly) throw readOnlyCollection();
  if (s.keysOf) s.ownChanges = (s.ownChanges ?? 0) + 1;
  return s;
}

function addToSet(ctx: NativeContext, self: Value, keys: Value[]): boolean {
  const s = setState(self);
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
  retainAll: [
    { params: ['List<T>'], returns: 'Boolean', impl: (ctx, self, [src]) => boolean(filterSet(ctx, self, src ?? null, true)) },
    { params: ['Set<T>'], returns: 'Boolean', impl: (ctx, self, [src]) => boolean(filterSet(ctx, self, src ?? null, true)) },
  ],
  removeAll: [
    { params: ['List<T>'], returns: 'Boolean', impl: (ctx, self, [src]) => boolean(filterSet(ctx, self, src ?? null, false)) },
    { params: ['Set<T>'], returns: 'Boolean', impl: (ctx, self, [src]) => boolean(filterSet(ctx, self, src ?? null, false)) },
  ],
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
      if (a.size === b.size && idsBesideTexts(self, other) === 'Set') readAsIds(itemsOf(other)!, true);
      return boolean(a.size === b.size && a.entries().every((e) => !!b.find(ctx, e.key)));
    },
  },
  hashCode: {
    params: [],
    returns: 'Integer',
    impl: (ctx, self) => integer(setState(self).store.entries().reduce<number>((h, e) => (h + ctx.hashCode(e.key)) | 0, 1)),
  },
  toString: {
    params: [],
    returns: 'String',
    impl: (ctx: NativeContext, self: Value) => {
      spellOutIds(self);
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
        store.put(ctx, asString(id), rec);
      });
      self.native = { store } satisfies MapState;
    },
  },
];

const mapMethods: Methods = {
  ...shared('Map'),
  deepClone: { params: [], returns: 'Map<K,V>', impl: (ctx, self) => ctx.newObject((self as { t: 'Ref'; v: ApexObject }).v.type, { store: deepCloneValues(ctx, mapState(self).store) } satisfies MapState) },
  put: { params: ['K', 'V'], returns: 'V', impl: (ctx, self, [k, v]) => (k === null && delete mapState(self).nullKeyHidden, writableMap(self).store.put(ctx, asString(k!), v!) ?? null) },
  putAll: [
    {
      params: ['Map<K,V>'],
      returns: 'void',
      impl: (ctx, self, [src]) => {
        if (src === null || src === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
        const target = writableMap(self).store;
        ctx.allocate(mapState(src).store.size * 2 * HEAP_BYTES.reference);
        for (const e of mapState(src).store.entries()) target.put(ctx, e.key, e.value);
      },
    },
    {
      params: ['List<V>'],
      returns: 'void',
      impl: (ctx, self, [src]) => {
        const key = typeArg(self, 0).name;
        if (key !== 'Id' && key !== 'String') throw new NotImplementedError(`Map<${key}, X>.putAll(List)`, ctx.loc);
        const store = writableMap(self).store;
        if (key === 'String') putRecordsByIdText(ctx, store, elements(src!));
        else if (putRecordsById(ctx, store, elements(src!))) mapState(self).nullKeyHidden = true;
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
  values: {
    params: [],
    returns: 'List<V>',
    impl: (ctx, self) =>
      ctx.newObject({ name: 'List', args: [typeArg(self, 1)] }, { items: (delete mapState(self).nullKeyHidden, mapState(self).store).entries().map((e) => asString(e.value)), mod: 0 } satisfies ListState),
  },
  equals: {
    params: ['Object'],
    returns: 'Boolean',
    impl: (ctx, self, [other]) => {
      if (!isA(other!, 'Map')) return boolean(false);
      const a = mapState(self).store;
      const b = mapState(other!).store;
      const unlike = a.size > 0 && (idsBesideTexts(self, other) ?? idsBesideTexts(other, self)) === 'Map';
      return boolean(
        !unlike &&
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
    impl: (ctx, self) => integer(mapState(self).store.entries().reduce<number>((h, e) => (h + (ctx.hashCode(e.key) ^ ctx.hashCode(e.value))) | 0, 1)),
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

export const collectionsClasses = defineNativeClasses({
  name: 'apex-values/collections',
  register(r) {
    const copyList = (_: NativeContext, self: ApexObject, copy: (v: Value) => Value): ListState => ({ items: (self.native as ListState).items.map(copy), mod: 0 });
    const copyStore = (ctx: NativeContext, self: ApexObject, copy: (v: Value) => Value): HashStore => {
      const store = new HashStore();
      for (const e of (self.native as SetState | MapState).store.entries()) store.put(ctx, copy(e.key), copy(e.value));
      return store;
    };
    r.defineClass('Iterable', { namespace: 'System', typeParams: ['T'] });
    r.defineClass('List', { namespace: 'System', typeParams: ['T'], constructors: listConstructors, instance: listMethods, copy: copyList, heapSize: listSize });
    r.defineClass('Set', {
      namespace: 'System',
      typeParams: ['T'],
      constructors: setConstructors,
      instance: setMethods,
      copy: (ctx, self, copy): SetState => ({ store: copyStore(ctx, self, copy) }),
      heapSize: storeSize(HEAP_BYTES.reference),
    });
    r.defineClass('Map', {
      namespace: 'System',
      typeParams: ['K', 'V'],
      constructors: mapConstructors,
      instance: mapMethods,
      copy: (ctx, self, copy): MapState => ({ store: copyStore(ctx, self, copy) }),
      heapSize: storeSize(2 * HEAP_BYTES.reference),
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

function listText(ctx: NativeContext, items: readonly Value[]): string {
  const shown = items.slice(0, 10).map((x) => ctx.toString(x));
  if (items.length > 10) shown.push('...');
  return `(${shown.join(', ')})`;
}
