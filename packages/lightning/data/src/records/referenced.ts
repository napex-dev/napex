// The object infos a record UI carries for the objects its lookups point at, which no recording pins down.
import type { Json } from '../shapes.ts';
import { unrecorded } from '../unrecorded.ts';

export function referencedInfos(of: { name: string }, targets: string[]): { [name: string]: Json } {
  const names = [...new Set(targets.length ? [...targets, 'Name'] : [])].filter((name) => name !== of.name);
  return Object.fromEntries(names.map((name) => [name, unrecorded(`the object info of ${name} in a record UI`)]));
}
