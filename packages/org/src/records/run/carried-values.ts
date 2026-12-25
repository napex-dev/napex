// The values one transaction of a live org leaves the next in the Platform Cache: shared, not copied, and rebound by the run that reads them (docs/explanation/design/preview.md).

import type { Value } from '@napex/apex-model';

const carried = new WeakSet<object>();

export const wasCarried = (v: object): boolean => carried.has(v);

export function carriedValues(store: Map<string, Map<string, Value>>): Map<string, Map<string, Value>> {
  return new Map(
    [...store].map(([id, values]) => {
      for (const v of values.values()) if (v !== null) carried.add(v);
      return [id, new Map(values)];
    }),
  );
}
