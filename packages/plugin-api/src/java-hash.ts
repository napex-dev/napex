// Java's String.hashCode and the order a java.util.HashMap iterates String keys in: what the org's hashCode and its native maps show (cases http/005, compression, json/009).

/** Java's String.hashCode. */
export function javaHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

/** Names in the order a java.util.HashMap iterates them: by bucket of the spread hash, insertion order within a bucket. */
export function javaHashOrder(names: string[]): string[] {
  let capacity = 16;
  while (names.length > capacity * 0.75) capacity *= 2;
  const buckets = new Map<number, string[]>();
  for (const name of names) {
    const h = javaHash(name);
    const slot = (h ^ (h >>> 16)) & (capacity - 1);
    const list = buckets.get(slot);
    if (list) list.push(name);
    else buckets.set(slot, [name]);
  }
  return [...buckets.keys()].sort((a, b) => a - b).flatMap((k) => buckets.get(k)!);
}
