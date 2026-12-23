// Fields the describe does not show. The REST describe is filtered by the
// field-level security of the user who builds the mirror, but classes compile
// against every field of the org (case sobjects/041 and a deployed class). The
// Tooling API's EntityParticle is not filtered, so the mirror adds the fields
// only it lists, marked hidden, and takes a field as writeable when either
// source says so (docs/explanation/design/language.md).

import { fromDescribeField } from './describe.ts';
import type { FieldSchema, SObjectSchema } from '@napex/mirror';
import type { Rest } from './org.ts';

/** An EntityParticle row: the columns the mirror reads. */
export interface Particle {
  EntityDefinition: { QualifiedApiName: string };
  QualifiedApiName: string;
  Label: string | null;
  DataType: string;
  Length?: number | null;
  Precision?: number | null;
  Scale?: number | null;
  Digits?: number | null;
  IsCreatable: boolean;
  IsUpdatable: boolean;
  IsCalculated?: boolean;
  IsAutonumber?: boolean;
  IsDefaultedOnCreate?: boolean;
  IsNillable?: boolean;
  IsIdLookup?: boolean;
  IsUnique?: boolean;
  IsCaseSensitive?: boolean;
  IsHtmlFormatted?: boolean;
  IsNameField?: boolean;
  RelationshipName?: string | null;
  ReferenceTo?: { referenceTo: string[] | string | null } | null;
}

export const PARTICLE_COLUMNS = [
  'EntityDefinition.QualifiedApiName',
  'QualifiedApiName',
  'Label',
  'DataType',
  'Length',
  'Precision',
  'Scale',
  'Digits',
  'IsCreatable',
  'IsUpdatable',
  'IsCalculated',
  'IsAutonumber',
  'IsDefaultedOnCreate',
  'IsNillable',
  'IsIdLookup',
  'IsUnique',
  'IsCaseSensitive',
  'IsHtmlFormatted',
  'IsNameField',
  'RelationshipName',
  'ReferenceTo',
];

/** EntityParticle data types that differ from the describe's. */
const TYPES: Record<string, string> = { integer: 'int' };

/**
 * The object with the fields only EntityParticle lists, marked hidden, and
 * writeable where either source says so. Without particles the describe's
 * fields may not be all, so the object is partial.
 */
export function withParticles(o: SObjectSchema, particles: readonly Particle[] | undefined): SObjectSchema {
  if (!particles?.length) return { ...o, partial: true };
  const byName = new Map(particles.map((p) => [p.QualifiedApiName.toLowerCase(), p]));
  const fields: FieldSchema[] = o.fields.map((f) => {
    const p = byName.get(f.name.toLowerCase());
    if (!p || (!p.IsCreatable && !p.IsUpdatable) || (f.createable && f.updateable)) return f;
    // Read-only for the building user only: Apex in classes may still write it.
    const out = { ...f };
    if (p.IsCreatable) out.createable = true;
    if (p.IsUpdatable) out.updateable = true;
    return out;
  });
  const known = new Set(o.fields.map((f) => f.name.toLowerCase()));
  const extra = particles.filter((p) => !known.has(p.QualifiedApiName.toLowerCase())).map(hiddenField);
  const out: SObjectSchema = { ...o, fields: [...fields, ...extra.sort((a, b) => a.name.localeCompare(b.name))] };
  delete out.partial;
  return out;
}

function hiddenField(p: Particle): FieldSchema {
  const ref = p.ReferenceTo?.referenceTo;
  const field = fromDescribeField({
    name: p.QualifiedApiName,
    label: p.Label ?? p.QualifiedApiName,
    type: TYPES[p.DataType] ?? p.DataType,
    length: p.Length ?? undefined,
    precision: p.Precision ?? undefined,
    scale: p.Scale ?? undefined,
    digits: p.Digits ?? undefined,
    nillable: p.IsNillable,
    createable: p.IsCreatable,
    updateable: p.IsUpdatable,
    defaultedOnCreate: p.IsDefaultedOnCreate,
    calculated: p.IsCalculated,
    autoNumber: p.IsAutonumber,
    idLookup: p.IsIdLookup,
    unique: p.IsUnique,
    caseSensitive: p.IsCaseSensitive,
    htmlFormatted: p.IsHtmlFormatted,
    nameField: p.IsNameField,
    referenceTo: ref ? (Array.isArray(ref) ? ref : [ref]) : undefined,
    relationshipName: p.RelationshipName ?? null,
  });
  return { ...field, hidden: true };
}

/** Objects per EntityParticle query: the names go in the URL. */
const CHUNK = 40;

/**
 * Every object's particles, by lowercase object name. A chunk that fails is
 * reported through `failed` and its objects get none, which makes them partial.
 */
export async function particlesOf(
  names: readonly string[],
  rest: Rest,
  pool: <T, R>(items: T[], task: (item: T) => Promise<R>) => Promise<R[]>,
  failed: string[],
  progress?: (done: number, total: number) => void,
): Promise<Map<string, Particle[]>> {
  const chunks: string[][] = [];
  for (let i = 0; i < names.length; i += CHUNK) chunks.push(names.slice(i, i + CHUNK));
  const out = new Map<string, Particle[]>();
  let done = 0;
  await pool(chunks, async (chunk) => {
    try {
      for (const p of await particlesOfChunk(chunk, rest)) {
        const key = p.EntityDefinition.QualifiedApiName.toLowerCase();
        const list = out.get(key) ?? [];
        list.push(p);
        out.set(key, list);
      }
    } catch (err) {
      const which = chunk.length === 1 ? chunk[0] : `${chunk.length} objects, ${chunk[0]}…${chunk.at(-1)}`;
      failed.push(`fields of ${which}: ${(err as Error).message}`);
    }
    progress?.((done += chunk.length), names.length);
  });
  return out;
}

type Page<T> = { done: boolean; records: T[] };
const select = (where: string) => `/tooling/query?q=${encodeURIComponent(`SELECT ${PARTICLE_COLUMNS.join(', ')} FROM EntityParticle WHERE ${where}`)}`;
const inList = (names: readonly string[]) => `EntityDefinition.QualifiedApiName IN (${names.map((n) => `'${n}'`).join(', ')})`;

/** Rows per page when one object's particles are read by name. */
const PAGE = 1000;

/**
 * EntityParticle has no queryMore: a query must fit one page. A chunk whose
 * rows do not is split in two; one object's rows are read in pages by name.
 */
async function particlesOfChunk(chunk: readonly string[], rest: Rest): Promise<Particle[]> {
  // Over a page, the API either answers done: false or refuses the query outright.
  const page = (await rest(select(inList(chunk))).catch((err: Error) => {
    if (/queryMore/.test(err.message)) return { done: false, records: [] };
    throw err;
  })) as Page<Particle>;
  if (page.done) return page.records;
  if (chunk.length > 1) {
    const half = Math.ceil(chunk.length / 2);
    return [...(await particlesOfChunk(chunk.slice(0, half), rest)), ...(await particlesOfChunk(chunk.slice(half), rest))];
  }
  const rows: Particle[] = [];
  let after = '';
  for (;;) {
    const where = `${inList(chunk)}${after ? ` AND QualifiedApiName > '${after}'` : ''} ORDER BY QualifiedApiName LIMIT ${PAGE}`;
    const { records } = (await rest(select(where))) as Page<Particle>;
    rows.push(...records);
    if (records.length < PAGE) return rows;
    after = records.at(-1)!.QualifiedApiName;
  }
}
