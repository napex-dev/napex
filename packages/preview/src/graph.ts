// What a component loads, read off its source without compiling it: the project's bundles, the Apex methods they import, and what they import of `lightning/` modules.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Component } from './components.ts';

export interface Loads {
  /** The component itself and every `c/` bundle it reaches, those the project lacks too. */
  bundles: Set<string>;
  /** `Cls.method` or `ns.Cls.method`, from `@salesforce/apex/Cls.method`. */
  apex: Set<string>;
  /** `lightning/module.export`, or `lightning/module` for a default import: the names a Gap goes by. */
  imports: Set<string>;
}

/** The class of an Apex method as `apex` names it. */
export const classOf = (method: string): string => method.slice(0, method.lastIndexOf('.'));

/** The files of a bundle the compiler reads. */
export function bundleFiles(dir: string): string[] {
  try {
    return readdirSync(dir, { withFileTypes: true, recursive: true })
      .filter((e) => e.isFile() && /\.(js|ts|html|css)$/.test(e.name) && !e.parentPath.includes('__tests__'))
      .map((e) => join(e.parentPath, e.name));
  } catch {
    return [];
  }
}

const camel = (tag: string) => tag.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());

/** The folders of the `lightning/` bundles the preview brings itself (modules.ts). */
const BUILT_IN = ['./client/lightning/', './recipes/'].map((folder) => fileURLToPath(new URL(folder, import.meta.url)));

/**
 * The adapters that the preview's own `lightning-*` components call for these bundles: a state can mock them, though
 * the project's code imports none of them. Those of the published base components are not looked for, as none calls one.
 */
export function builtInCalls(bundles: Iterable<string>, components: Map<string, Component>): Set<string> {
  const calls = new Set<string>();
  const used = new Set<string>();
  const read = (dir: string) => {
    for (const file of bundleFiles(dir)) {
      let source;
      try {
        source = readFileSync(file, 'utf8');
      } catch {
        continue;
      }
      for (const [, tag] of source.matchAll(/<lightning-([a-z0-9_-]+)/g)) used.add(camel(tag!));
      for (const [, child] of source.matchAll(/(?:from|import)\s*\(?\s*['"]lightning\/(\w+)['"]/g)) used.add(child!);
    }
  };
  for (const bundle of bundles) read(components.get(bundle)?.dir ?? '');
  // A set grows while it is walked, so what a built-in component loads is walked too.
  for (const name of used) {
    for (const folder of BUILT_IN) {
      const dir = join(folder, name);
      read(dir);
      for (const file of bundleFiles(dir)) {
        const source = readFileSync(file, 'utf8');
        for (const [, adapter] of source.matchAll(/mockable\(\s*['"](lightning\/[\w.]+)['"]/g)) calls.add(adapter!);
        for (const [, names, module] of source.matchAll(/^\s*import\s*\{([^}]*)\}\s*from\s*['"](lightning\/ui\w+Api)['"]/gm)) {
          for (const named of names!.split(',')) if (named.trim()) calls.add(`${module}.${named.trim().split(/\s+as\s+/)[0]}`);
        }
      }
    }
  }
  return calls;
}

export function loadsOf(name: string, components: Map<string, Component>): Loads {
  const out: Loads = { bundles: new Set([name]), apex: new Set(), imports: new Set() };
  // A set grows while it is walked, so what a child loads is walked too.
  for (const bundle of out.bundles) {
    for (const file of bundleFiles(components.get(bundle)?.dir ?? '')) {
      let source;
      try {
        source = readFileSync(file, 'utf8');
      } catch {
        continue;
      }
      if (file.endsWith('.html')) for (const [, tag] of source.matchAll(/<c-([a-z0-9_-]+)/g)) out.bundles.add(camel(tag!));
      else {
        for (const [, child] of source.matchAll(/(?:from|import)\s*\(?\s*['"]c\/([\w$]+)['"]/g)) out.bundles.add(child!);
        for (const [, method] of source.matchAll(/(?:from|import)\s*['"]@salesforce\/apex(?:Continuation)?\/([\w.]+\.\w+)['"]/g)) out.apex.add(method!);
        for (const [, clause, module] of source.matchAll(/^\s*import\s+([^'";]+?)\s+from\s*['"](lightning\/\w+)['"]/gm)) {
          const braces = /\{([^}]*)\}/.exec(clause!)?.[1];
          for (const named of braces?.split(',') ?? []) {
            const imported = named.trim().split(/\s+as\s+/)[0]!;
            if (imported) out.imports.add(`${module}.${imported}`);
          }
          if (/^[\w$]+\s*(,|$)/.test(clause!.trim())) out.imports.add(module!);
        }
      }
    }
  }
  return out;
}
