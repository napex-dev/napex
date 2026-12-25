// How custom names and namespaces relate: a package's metadata lives under its prefix (`lib__Thing__c`) and its own code writes the names bare (`Thing__c`).

export function qualify(namespace: string | undefined, name: string): string {
  if (!namespace || !/__(?:c|r|mdt|e|x|b)$/i.test(name)) return name;
  return name.split('__').length === 2 ? `${namespace}__${name}` : name;
}

export function meantByBareName<T>(found: readonly T[], namespaceOf: (item: T) => string | null, caller: string | undefined): T | null {
  const of = (namespace: string | null) => found.find((item) => (namespaceOf(item)?.toLowerCase() ?? null) === namespace);
  return (caller ? of(caller.toLowerCase()) : undefined) ?? of(null) ?? (found.length === 1 ? found[0]! : null);
}

export function unprefixed(name: string): string | null {
  return /^[a-z][a-z0-9]*__.+__[a-z]+$/i.test(name) ? name.slice(name.indexOf('__') + 2).toLowerCase() : null;
}
