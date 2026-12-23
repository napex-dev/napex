import { describe, expect, it } from 'vitest';
import { pullSignatures, type ApexClassRow, type PullIo } from '@napex/managed';

const global: ApexClassRow = { SymbolTable: { name: 'Acme.Log', tableDeclaration: { modifiers: ['global'] } } };
const internal: ApexClassRow = { SymbolTable: { name: 'Acme.Internal', tableDeclaration: { modifiers: ['public'] } } };
const noTable: ApexClassRow = { SymbolTable: null };

/** An org that gives the answers in turn, repeating the last one. */
function org(...answers: ApexClassRow[][]) {
  const seen = { queries: 0, pauses: [] as number[] };
  const io: PullIo = {
    query: async () => answers[Math.min(seen.queries++, answers.length - 1)]!,
    pause: async (ms) => void seen.pauses.push(ms),
  };
  return { io, seen };
}

const pull = (io: PullIo) => pullSignatures('my-org', 'Acme', io);

describe('pullSignatures', () => {
  it('reads the global classes, although other classes have no symbol table', async () => {
    const { io, seen } = org([global, noTable]);
    expect((await pull(io)).classes.map((c) => c.name)).toEqual(['Log']);
    expect(seen).toEqual({ queries: 1, pauses: [] });
  });

  it('says that the namespace has no Apex classes when no row comes, without a retry', async () => {
    const { io, seen } = org([]);
    await expect(pull(io)).rejects.toThrow('namespace Acme has no Apex classes in my-org');
    expect(seen.queries).toBe(1);
  });

  it('asks again while no row has a symbol table', async () => {
    const { io, seen } = org([noTable], [noTable], [global]);
    expect((await pull(io)).classes.map((c) => c.name)).toEqual(['Log']);
    expect(seen.queries).toBe(3);
  });

  it('gives up after growing pauses, and does not claim the package has no global classes', async () => {
    const { io, seen } = org([noTable, noTable]);
    const error = await pull(io).then(() => '', (e: Error) => e.message);
    expect(error).toContain('without their symbol tables, 4 times');
    expect(error).toContain('run this one again alone');
    expect(error).toContain('can look the same');
    expect(seen.queries).toBe(4);
    expect(seen.pauses).toEqual([...seen.pauses].sort((a, b) => a - b));
    expect(new Set(seen.pauses).size).toBe(3);
  });

  it('refuses symbol tables of which none is global, instead of writing an empty package', async () => {
    const { io, seen } = org([internal, noTable]);
    await expect(pull(io)).rejects.toThrow('no symbol table is of a global class');
    expect(seen.queries).toBe(1);
  });
});
