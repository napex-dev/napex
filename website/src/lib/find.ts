export type Kind = 'feature' | 'component' | 'module' | 'function' | 'class' | 'method' | 'namespace';
export interface Findable { label: string; kind: Kind; state: string; words: string }

const groupOf = (kind: Kind) => (kind === 'feature' ? 'features' : kind === 'component' || kind === 'module' || kind === 'function' ? 'lightning' : 'apex');
export type Found<T> = Record<ReturnType<typeof groupOf>, T[]>;

export const short = (name: string) => name.replace(/^System\./, '');

function rankFeature(name: string, words: string, asked: string): number {
  if (name === asked || name === `${asked}s`) return 0;
  const parts = asked.split(/[\s-]+/).filter(Boolean).map((part) => (part.length > 3 ? part.replace(/s$/, '') : part));
  const has = (text: string) => parts.every((part) => text.split(/[\s-]+/).some((word) => word.startsWith(part)));
  if (has(name)) return 1;
  return has(`${name} ${words}`) ? 2 : -1;
}

function rankCode(name: string, typed: string): number {
  const full = name.replace(/\(\)$/, ''), bare = (text: string) => text.replace(/-/g, '');
  const whole = bare(full), last = bare(full.replace(/^lightning-/, '').replace(/^.*[./]/, '')), asked = bare(typed);
  if (whole === asked || last === asked) return 0;
  if (whole.endsWith(`.${asked}`)) return 1;
  if (whole.startsWith(asked) || last.startsWith(asked)) return 2;
  return asked.length > 2 && whole.includes(asked) ? 3 : -1;
}

export function find<T extends Findable>(entries: readonly T[], typed: string): Found<T> {
  const asked = typed.trim().toLowerCase(), code = short(asked.replace(/^system\./, 'System.')).replace(/\(.*$/, '').replace(/[\s<>]+/g, '');
  const best = (group: keyof Found<T>) => entries
    .filter((entry) => groupOf(entry.kind) === group)
    .map((entry) => ({ entry, rank: group === 'features' ? rankFeature(entry.label.toLowerCase(), entry.words, asked) : rankCode(entry.label.toLowerCase(), code) }))
    .filter(({ rank }) => rank >= 0)
    .sort((a, b) => a.rank - b.rank || Number(a.entry.state === 'missing') - Number(b.entry.state === 'missing') || a.entry.label.length - b.entry.label.length)
    .map(({ entry }) => entry);
  return asked && code ? { features: best('features'), lightning: best('lightning'), apex: best('apex') } : { features: [], lightning: [], apex: [] };
}
