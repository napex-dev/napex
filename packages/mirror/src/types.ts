// Which type names exist in the org beyond its SObjects: the platform's Apex
// types and the org's own Apex classes (docs/explanation/design/language.md). With a complete
// mirror, a name that is none of these, nor an SObject, is certainly not a type.

import type { ApexTypeNames } from './format.ts';

/**
 * Platform types the Tooling API's completions leave out: marker interfaces,
 * which have no members. Found by `napex validate` on org code.
 */
const UNLISTED_PLATFORM_TYPES: Record<string, string[]> = {
  database: ['AllowsCallouts', 'RaisesPlatformEvents', 'Stateful'],
};

export class TypeNames {
  /** Lowercase type name → present. Platform types by bare and qualified name; org classes as the org writes them. */
  private readonly types = new Set<string>();
  /** Lowercase platform namespace → its type names, lowercase. */
  private readonly platform = new Map<string, Set<string>>();
  /** Lowercase namespaces of the org's classes (managed packages). */
  private readonly classNamespaces = new Set<string>();
  private readonly objects: Set<string>;

  /**
   * @param objects every SObject name of the org
   * @param certain whether the lists are whole: false makes every name possible
   */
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
        // Code in the same namespace (the org's own, in a namespaced org) writes the class bare.
        this.types.add(key.slice(dot + 1));
      }
    }
  }

  /**
   * Whether a written type name (`Foo`, `Schema.Account`, `ns.Cls.Inner`) may
   * name a type of the org. false only when certain. User classes and native
   * classes are the caller's to resolve first; this knows the org's names.
   */
  mayExist(name: string): boolean {
    if (!this.certain) return true;
    const parts = name.toLowerCase().split('.');
    const [first, second] = parts;
    if (parts.length === 1) return this.types.has(first!) || this.objects.has(first!);
    if (parts.length === 2 && first === 'schema' && this.objects.has(second!)) return true;
    const inPlatform = this.platform.get(first!);
    if (inPlatform) {
      // Inner types of platform types (`Flow.Interview.MyFlow`, `Component.Apex.X`) are not listed.
      if (parts.length > 2) return true;
      return inPlatform.has(second!);
    }
    if (this.classNamespaces.has(first!)) return parts.length > 2 || this.types.has(`${first}.${second}`);
    // `Outer.Inner` of a type the org has: its inner types are not listed.
    return this.types.has(first!) || this.objects.has(first!);
  }
}
