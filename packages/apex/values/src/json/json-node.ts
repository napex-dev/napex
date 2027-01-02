// The tree JSON is read into and written from, with the refusal a node raises when it is read.

import { type ApexException } from '@napex/apex-model';

export type Node = (
  | { k: 'null' }
  | { k: 'bool'; v: boolean }
  | { k: 'num'; text: string; pos: number }
  | { k: 'str'; v: string; pos: number }
  | { k: 'arr'; items: Node[]; pos: number; fail?: ApexException }
  | { k: 'obj'; entries: [string, Node][]; pos: number; fail?: ApexException }
) & {
  lead?: { ch: string; i: number; src: string };
  token?: { src: string; end: number };
};

export const NULL: Node = { k: 'null' };
