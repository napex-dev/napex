// SOQL GROUP BY ROLLUP and CUBE: the sets of grouped fields a query groups by (cases soql/210-213, recorded in the org).

/**
 * The fields each group keeps, as flags per GROUP BY field, in the order the org lists them: the grand total first, then the whole key, then the
 * subtotals. ROLLUP(a, b) keeps the leading fields (a b, a, none); CUBE keeps every subset. A field a group does not keep reads null in it.
 */
export function groupingSets(count: number, kind: 'rollup' | 'cube'): boolean[][] {
  const sets: boolean[][] = [];
  if (kind === 'rollup') for (let kept = count; kept >= 0; kept--) sets.push(Array.from({ length: count }, (_, i) => i < kept));
  else for (let mask = (1 << count) - 1; mask >= 0; mask--) sets.push(Array.from({ length: count }, (_, i) => (mask & (1 << (count - 1 - i))) !== 0));
  const none = sets.find((s) => s.every((k) => !k))!;
  return [none, ...sets.filter((s) => s !== none)];
}

/**
 * The records grouped by `keyFor`, once for each set of kept fields (a plain GROUP BY has the one, undefined), in the order a group's first record comes.
 * `caseClash` is the error for two keys that differ only in case, which the org may fold.
 */
export function groupRecords<R>(records: readonly R[], sets: readonly (boolean[] | undefined)[], keyFor: (r: R, kept?: boolean[]) => string, caseClash: () => Error): { rows: R[]; kept?: boolean[] }[] {
  const groups: { rows: R[]; kept?: boolean[] }[] = [];
  for (const kept of sets) {
    const byKey = new Map<string, { rows: R[]; kept?: boolean[] }>();
    const spelled = new Map<string, string>();
    for (const r of records) {
      const key = keyFor(r, kept);
      const lower = key.toLowerCase();
      if (spelled.get(lower) !== undefined && spelled.get(lower) !== key) throw caseClash();
      spelled.set(lower, key);
      let g = byKey.get(key);
      if (!g) groups.push((g = kept ? { rows: [], kept } : { rows: [] })), byKey.set(key, g);
      g.rows.push(r);
    }
  }
  return groups;
}
