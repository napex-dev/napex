import { describe, expect, it } from 'vitest';
import { integer } from '@napex/apex-model';
import type { Batch, CompiledFlow, Element, Frame } from './compiled.ts';
import type { FlowHost } from './host.ts';
import { advance } from './scheduler.ts';

const frame = (id: number): Frame => ({ host: { checkStop: () => {} } as FlowHost, flow: undefined as never, slots: [integer(id)], record: undefined, prior: undefined, recordWritable: true, recordIsCopy: false });
const idOf = (fr: Frame): number => (fr.slots[0] as { v: number }).v;

describe('the in-step scheduler', () => {
  it('serves interviews that reach the same batch element together, once for all of them', () => {
    const performed: number[][] = [];
    const batch: Batch<number> = { perform: (entries) => performed.push(entries.map((e) => idOf(e.frame))) };
    const after: Element = { name: 'After', run: () => null };
    const wait: Element = { name: 'Wait', run: (fr) => ({ batch, request: idOf(fr), then: after }) };
    const before: Element = { name: 'Before', run: () => wait };
    const flow = { def: undefined as never, slots: 1, start: before, outcomes: [], entry: null, bindings: new Map(), unbuilt: [] } satisfies CompiledFlow;
    advance([frame(1), frame(2), frame(3)], flow);
    expect(performed).toEqual([[1, 2, 3]]);
  });

  it('sends each interview on to the element it asked for', () => {
    const batch: Batch<null> = { perform: () => {} };
    const trace: string[] = [];
    const end: Element = { name: 'End', run: (fr) => (trace.push(`end ${idOf(fr)}`), null) };
    const wait: Element = { name: 'Wait', run: (fr) => (idOf(fr) === 2 ? { batch, request: null, then: null } : { batch, request: null, then: end }) };
    advance([frame(1), frame(2)], { def: undefined as never, slots: 1, start: wait, outcomes: [], entry: null, bindings: new Map(), unbuilt: [] });
    expect(trace).toEqual(['end 1']);
  });

  it('asks at each step whether to stop, so steps that lead back to themselves can end', () => {
    let steps = 0;
    const fr = { ...frame(1), host: { checkStop: () => { if (++steps > 5) throw new Error('stopped'); } } as FlowHost };
    const round: Element = { name: 'Round', run: () => round };
    expect(() => advance([fr], { def: undefined as never, slots: 1, start: round, outcomes: [], entry: null, bindings: new Map(), unbuilt: [] })).toThrow('stopped');
  });

  describe('a fault of a batch', () => {
    const fault = { code: 'APEX_FAILED', message: 'boom', unhandled: 'boom Error ID: 1-1 (1)' };
    const failing: Batch<null> = { perform: (entries) => void (entries.find((e) => idOf(e.frame) === 2)!.fault = fault) };
    const flowOf = (start: Element) => ({ def: undefined as never, slots: 1, start, outcomes: [], entry: null, bindings: new Map(), unbuilt: [] }) satisfies CompiledFlow;

    it('sends the interview that faulted down its fault connector with the message, and the others on', () => {
      const trace: string[] = [];
      const done: Element = { name: 'Done', run: (fr) => (trace.push(`done ${idOf(fr)} ${fr.faultMessage ?? '-'}`), null) };
      const caught: Element = { name: 'Caught', run: (fr) => (trace.push(`caught ${idOf(fr)} ${fr.faultMessage}`), null) };
      const wait: Element = { name: 'Wait', run: () => ({ batch: failing, request: null, then: done, onFault: caught }) };
      const failures = advance([frame(1), frame(2)], flowOf(wait));
      expect(failures).toEqual([]);
      expect(trace).toEqual(['done 1 -', 'caught 2 boom']);
    });

    it('ends an interview that faulted where nothing handles it, and returns it as a failure', () => {
      const trace: string[] = [];
      const done: Element = { name: 'Done', run: (fr) => (trace.push(`done ${idOf(fr)}`), null) };
      const wait: Element = { name: 'Wait', run: () => ({ batch: failing, request: null, then: done }) };
      const failures = advance([frame(1), frame(2)], flowOf(wait));
      expect(trace).toEqual(['done 1']);
      expect(failures.map((f) => [idOf(f.frame), f.fault])).toEqual([[2, fault]]);
    });
  });
});
