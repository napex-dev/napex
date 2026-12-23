// Names under a package's namespace: a package's source names its objects and fields without the prefix the org gives them once installed.

import { qualify } from '@napex/plugin-api';

export { qualify };

/**
 * The CumulusCI tokens of unpackaged metadata (`%%%NAMESPACE%%%`, `%%%NAMESPACE_DOT%%%`, `___NAMESPACE___`...), as they read when the metadata is deployed
 * unmanaged, which is how EDA's CI runs its tests: no namespace in front of a name, no dot, and `c` for the namespace of a Lightning component.
 */
export function unmanagedTokens(text: string): string {
  return text.replace(/%%%NAMESPACE_OR_C%%%/g, 'c').replace(/%%%NAMESPACE(?:_DOT|ED_ORG)?%%%|___NAMESPACE___/g, '');
}

/** `Object__c.Field__c`: every part qualified. */
export function qualifyPath(namespace: string | undefined, path: string | null | undefined): string | undefined {
  return path == null ? undefined : namespace ? path.split('.').map((part) => qualify(namespace, part)).join('.') : path;
}

/** A formula or default value: inside the package it names its own objects and fields bare, outside they carry the namespace. */
export function qualifyFormula(namespace: string | undefined, text: string | undefined): string | undefined {
  if (!namespace || text === undefined) return text;
  return text.replace(/(?<![A-Za-z0-9_])[A-Za-z0-9_]+__(?:c|r|mdt|e|x|b)(?![A-Za-z0-9_])/g, (name) => qualify(namespace, name));
}
