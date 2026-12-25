// Vitest's global setup: a test run of every file holds the machine's full-run turn until it ends; a filtered or watching run takes none.

import type { TestProject } from 'vitest/node';
import { inFullRunTurn } from './full-run.ts';

export default async function takeFullRunTurn({ vitest }: TestProject): Promise<(() => Promise<void>) | undefined> {
  const { filenamePattern } = vitest as unknown as { filenamePattern?: string[] };
  const { watch, changed, related, shard } = vitest.config;
  if (filenamePattern || vitest.getGlobalTestNamePattern() || watch || changed || related || shard) return undefined;
  let release!: () => void;
  const released = new Promise<void>((done) => (release = done));
  let turn!: Promise<void>;
  await new Promise<void>((taken, failed) => {
    turn = inFullRunTurn(() => {
      taken();
      return released;
    });
    turn.catch(failed);
  });
  return () => {
    release();
    return turn;
  };
}
