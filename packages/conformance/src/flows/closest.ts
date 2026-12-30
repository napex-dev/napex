// The names nearest a name that is wrong, as the end of a message.

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (const [i, x] of [...a].entries()) {
    const next = [i + 1];
    for (const [j, y] of [...b].entries()) next.push(Math.min(next[j]! + 1, row[j + 1]! + 1, row[j]! + (x === y ? 0 : 1)));
    row = next;
  }
  return row[b.length]!;
}

export function closest(name: string, names: readonly string[]): string {
  const wanted = name.toLowerCase();
  const near = names
    .map((n) => ({ n, away: n.toLowerCase().includes(wanted) || wanted.includes(n.toLowerCase()) ? 1 : distance(wanted, n.toLowerCase()) }))
    .filter(({ away }) => away <= Math.max(2, wanted.length / 3))
    .sort((a, b) => a.away - b.away)
    .slice(0, 3);
  return near.length ? `: did you mean ${near.map(({ n }) => n).join(', ')}?` : '';
}
