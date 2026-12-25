// Which type names exist in the org beyond its SObjects: with a complete schema, any other name is certainly not a type.
import type { ApexTypeNames } from './format.ts';

const UNLISTED_PLATFORM_TYPES: Record<string, string[]> = {
  database: ['AllowsCallouts', 'RaisesPlatformEvents', 'Stateful'],
};

export class TypeNames {
  private readonly types = new Set<string>();
  private readonly platform = new Map<string, Set<string>>();
  private readonly classNamespaces = new Set<string>();
  private readonly objects: Set<string>;

  private readonly certain: boolean;

  constructor(objects: Iterable<string>, names: ApexTypeNames | undefined, certain: boolean) {
    this.certain = certain;
    this.objects = new Set([...objects].map((o) => o.toLowerCase()));
    for (const [ns, list] of [...Object.entries(names?.platform ?? {}), ...Object.entries(UNLISTED_PLATFORM_TYPES)]) {
      const set = this.platform.get(ns.toLowerCase()) ?? new Set();
      for (const n of list) set.add(n.toLowerCase());
      this.platform.set(ns.toLowerCase(), set);
      for (const n of set) this.types.add(n);
    }
    for (const c of names?.classes ?? []) {
      const key = c.toLowerCase();
      this.types.add(key);
      const dot = key.indexOf('.');
      if (dot > 0) {
        this.classNamespaces.add(key.slice(0, dot));
        this.types.add(key.slice(dot + 1));
      }
    }
  }

  mayExist(name: string): boolean {
    if (!this.certain) return true;
    const parts = name.toLowerCase().split('.');
    const [first, second] = parts;
    if (parts.length === 1) return this.types.has(first!) || this.objects.has(first!);
    if (parts.length === 2 && first === 'schema' && this.objects.has(second!)) return true;
    const inPlatform = this.platform.get(first!);
    if (inPlatform) {
      if (parts.length > 2) return true;
      return inPlatform.has(second!);
    }
    if (this.classNamespaces.has(first!)) return parts.length > 2 || this.types.has(`${first}.${second}`);
    return this.types.has(first!) || this.objects.has(first!);
  }
}
