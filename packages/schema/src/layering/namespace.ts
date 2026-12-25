// Names under a package's namespace: a package's source names its objects and fields without the prefix the org gives them once installed.

import { qualify } from '@napex/apex-model';

export { qualify };

export function unmanagedTokens(text: string): string {
  return text.replace(/%%%NAMESPACE_OR_C%%%/g, 'c').replace(/%%%NAMESPACE(?:_DOT|ED_ORG)?%%%|___NAMESPACE___/g, '');
}

export function qualifyPath(namespace: string | undefined, path: string | null | undefined): string | undefined {
  return path == null ? undefined : namespace ? path.split('.').map((part) => qualify(namespace, part)).join('.') : path;
}

export function qualifyFormula(namespace: string | undefined, text: string | undefined): string | undefined {
  if (!namespace || text === undefined) return text;
  return text.replace(/(?<![A-Za-z0-9_])[A-Za-z0-9_]+__(?:c|r|mdt|e|x|b)(?![A-Za-z0-9_])/g, (name) => qualify(namespace, name));
}
