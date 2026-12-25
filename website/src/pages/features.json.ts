import type { APIRoute } from 'astro';
import { short, type Kind } from '../lib/find.ts';
import { components, modules } from '../lib/lightning.ts';
import { topics } from '../lib/platform.ts';
import { namespaces, untouched } from '../lib/supported.ts';

type Row = [label: string, kind: Kind, state: string, words?: string];

const classes = namespaces.flatMap((namespace) => [...namespace.built, ...namespace.unbuilt].flatMap(({ name, state, runs, missing }): Row[] => {
  const label = short(`${namespace.name}.${name}`);
  return [
    [label, 'class', state],
    ...runs.map((method): Row => [`${label}.${method}()`, 'method', 'runs']),
    ...missing.map((method): Row => [`${label}.${method}()`, 'method', 'missing']),
  ];
}));
const lightning = [
  ...components.runs.map((name): Row => [name, 'component', 'runs']),
  ...components.missing.map((name): Row => [name, 'component', 'missing']),
  ...modules.flatMap(({ name, state, runs, missing }): Row[] => [
    [name, 'module', state],
    ...runs.map((each): Row => [`${name}.${each}`, 'function', 'runs']),
    ...missing.map((each): Row => [`${name}.${each}`, 'function', 'missing']),
  ]),
];
const rows: Row[] = [
  ...topics.map(({ name, state, words = '' }): Row => [name, 'feature', state, words]),
  ...lightning,
  ...classes,
  ...untouched.map((name): Row => [name, 'namespace', 'missing']),
];

export const GET: APIRoute = () => new Response(JSON.stringify(rows), { headers: { 'content-type': 'application/json' } });
