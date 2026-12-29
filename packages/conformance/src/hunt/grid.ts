// The questions of a hunt: templates of Apex with slots, filled with every combination of the values its map lists.

type SetName = 'first' | 'second';

const SETS: readonly SetName[] = ['first', 'second'];

type Values = string[] | `@${string}`;

export interface Grid {
  about: string;
  helpers?: string[];
  first: Record<string, Values>;
  second: Record<string, Values>;
  methods?: Record<string, string>;
  classes?: Record<string, string>;
}

export type Lists = Record<string, Record<SetName, string[]> & { helpers?: string[] }>;

export interface Probe {
  set: SetName;
  template: string;
  form: 'method' | 'class';
  slots: Record<string, string>;
  text: string;
}

export const helpersOf = (grid: Grid, lists: Lists): string[] => {
  const named = new Set(SETS.flatMap((set) => Object.values(grid[set]).flatMap((v) => (typeof v === 'string' ? [v.slice(1)] : []))));
  return [...new Set([...named].flatMap((name) => lists[name]?.helpers ?? [])), ...(grid.helpers ?? [])];
};

function valuesOf(grid: Grid, lists: Lists, set: SetName): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(grid[set]).map(([slot, values]) => {
      const list = typeof values === 'string' ? lists[values.slice(1)]?.[set] : values;
      if (!list?.length) throw new Error(`slot ${slot} of the ${set} set has no values: ${JSON.stringify(values)}`);
      return [slot, [...new Set(list)]];
    }),
  );
}

const combinations = (slots: string[], values: Record<string, string[]>): Record<string, string>[] => slots.reduce<Record<string, string>[]>((made, slot) => made.flatMap((m) => values[slot]!.map((value) => ({ ...m, [slot]: value }))), [{}]);

export function probesOf(grid: Grid, lists: Lists): Probe[] {
  const [first, second] = [valuesOf(grid, lists, 'first'), valuesOf(grid, lists, 'second')];
  const names = Object.keys(first);
  const other = [...names.filter((n) => !(n in second)), ...Object.keys(second).filter((n) => !(n in first))];
  if (other.length) throw new Error(`the two sets fill different slots: ${other.join(', ')}`);
  const templates = [...Object.entries(grid.methods ?? {}).map(([name, text]) => ({ name, text, form: 'method' as const })), ...Object.entries(grid.classes ?? {}).map(([name, text]) => ({ name, text, form: 'class' as const }))];
  const twice = templates.find((t, i) => templates.findIndex((u) => u.name === t.name) !== i);
  if (twice) throw new Error(`two templates are named ${twice.name}`);
  const seen = new Set<string>();
  return templates.flatMap(({ name, text, form }) => {
    if (form === 'method' && (!/\bm\(/.test(text) || text.includes('\n'))) throw new Error(`template ${name}: a method takes one line and is named m`);
    if (form === 'class' && !text.includes('{C}')) throw new Error(`template ${name}: a class is named {C}`);
    const slots = names.filter((slot) => text.includes(`{${slot}}`));
    return SETS.flatMap((set) =>
      combinations(slots, set === 'first' ? first : second).flatMap((filled): Probe[] => {
        const written = text.replace(/\{(\w+)\}/g, (all, slot: string) => filled[slot] ?? all);
        if (seen.has(written)) return [];
        seen.add(written);
        return [{ set, template: name, form, slots: filled, text: written }];
      }),
    );
  });
}
