// How custom names and namespaces relate: a package's metadata lives under its prefix (`lib__Thing__c`) and its own code writes the names bare (`Thing__c`).

/** `Name__c` as `ns__Name__c`: the name from outside the namespace. A name with a namespace already, a standard name, or no namespace to add stays as it is. */
export function qualify(namespace: string | undefined, name: string): string {
  if (!namespace || !/__(?:c|r|mdt|e|x|b)$/i.test(name)) return name;
  return name.split('__').length === 2 ? `${namespace}__${name}` : name;
}

/**
 * `ns__Name__c` as `Name__c` in the code of namespace `ns`, in the spelling it has: `getLocalName()` strips the prefix of the namespace the calling code is in
 * (NPSP's trigger handlers look an object up by it: `npe03__Recurring_Donation__c` stays whole in NPSP's own code). Any other name stays as it is.
 */
export function localName(name: string, callerNamespace: string | undefined): string {
  const prefix = callerNamespace ? `${callerNamespace.toLowerCase()}__` : undefined;
  return prefix && name.toLowerCase().startsWith(prefix) && /__[a-z]+$/i.test(name.slice(prefix.length)) ? name.slice(prefix.length) : name;
}

/**
 * Of the components of one bare name, the one that name means to code of the namespace `caller`: that namespace's own, else the project's,
 * else the one library's (case metadata/015 reads a package's record by its bare name from outside). null where only several libraries
 * have the name, which nothing settles; `namespaceOf` answers null for the project's.
 */
export function meantByBareName<T>(found: readonly T[], namespaceOf: (item: T) => string | null, caller: string | undefined): T | null {
  const of = (namespace: string | null) => found.find((item) => (namespaceOf(item)?.toLowerCase() ?? null) === namespace);
  return (caller ? of(caller.toLowerCase()) : undefined) ?? of(null) ?? (found.length === 1 ? found[0]! : null);
}

/** `btcdev__Name__mdt` as `name__mdt` in lower case: the name from inside the namespace. null for a name without a namespace. */
export function unprefixed(name: string): string | null {
  return /^[a-z][a-z0-9]*__.+__[a-z]+$/i.test(name) ? name.slice(name.indexOf('__') + 2).toLowerCase() : null;
}
