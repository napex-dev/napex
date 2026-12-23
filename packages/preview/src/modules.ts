// Serves component code as native ES modules: compiles each file on request and rewrites its imports to the URLs this server answers.

import { init, parse } from 'es-module-lexer';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CompileError, compileCached, compileFile, ownCode, type CompileProblem } from './compile.ts';
import type { Component } from './components.ts';
import { bundleFiles } from './graph.ts';
import { baseDir, baseVersion, published } from './packages.ts';
import { virtualModule } from './virtual.ts';
import type { Facts } from './facts.ts';
import { iconLibrary, isIconLibrary } from './iconbundle.ts';

export const clientDir = join(dirname(fileURLToPath(import.meta.url)), 'client');

const LIGHTNING = join(baseDir, 'src', 'lightning');
/** The server's own bundles: a `lightning-*` component nobody publishes, by its name, and the box for those there are none of. */
const OWN = join(clientDir, 'lightning');
/** Those of base-components-recipes, under their own licence (recipes/README.md). */
const RECIPES = join(clientDir, '..', 'recipes');
const UNAVAILABLE = 'unavailable';
const ownDir = (bundle: string) => (bundle === UNAVAILABLE ? join(clientDir, UNAVAILABLE) : ([join(OWN, bundle), join(RECIPES, bundle)].find((dir) => existsSync(dir)) ?? join(OWN, bundle)));
const EMPTY = '/m/empty.js';

/** Where a module's file is: what its relative imports are resolved against. */
interface Origin {
  /** `c` for the project's bundles, `l` for the base components, `o` for the server's own. */
  root: 'c' | 'l' | 'o';
  bundle: string;
  /** The bundle's folder. */
  dir: string;
  file: string;
}

export interface ModuleHost {
  components(): Map<string, Component>;
  facts(): Facts;
  /** Where compiled base modules are kept. */
  cacheDir: string;
  /** A file did not compile. */
  broken(problem: CompileProblem): void;
}

export interface Modules {
  ready: Promise<unknown>;
  /** The URL a component's main module is imported from. */
  urlOf(component: string): string | undefined;
  /** The file changed: later URLs of it are new ones. Returns the URL before and after; undefined when nothing can have loaded it. */
  bump(file: string): { from: string; to: string } | undefined;
  /** Compiles a project file without serving it; the problem, when it does not compile. */
  check(file: string): CompileProblem | undefined;
  /** `check` of every file of a bundle. */
  checkBundle(dir: string): CompileProblem[];
  /** Whether nothing provides `lightning/<name>`, so that an import of it is a stand-in and a Gap. */
  isStandIn(module: string): boolean;
  /** The code of a `/m/...` URL; undefined when there is no such module. Immutable when it cannot change while the server runs. */
  serve(url: URL): { code: string; immutable: boolean } | undefined;
}

/**
 * The names of a URL's path, decoded; undefined when one is not the name of a file or folder, such as `..` or a name
 * that holds a separator once decoded. Every route that reads a file takes its path through this.
 */
export function segments(path: readonly string[]): string[] | undefined {
  try {
    const names = path.map(decodeURIComponent);
    return names.every((name) => name && name !== '.' && name !== '..' && !/[/\\\0]/.test(name)) ? names : undefined;
  } catch {
    return undefined;
  }
}

const isFile = (path: string) => {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
};

export function moduleServer(host: ModuleHost): Modules {
  // Project files by path: how often each changed. Unique per server start, so a browser never reuses an older server's module.
  const versions = new Map<string, number>();
  const start = Date.now() % 1_000_000;
  const versionOf = (file: string) => versions.get(file) ?? start;
  /** A base module's code as served depends on its package and on how this code rewrites it. */
  const baseStamp = `${baseVersion()}-${createHash('sha1').update(readFileSync(fileURLToPath(import.meta.url))).update(ownCode).update(readFileSync(new URL(`./iconbundle${extname(import.meta.url)}`, import.meta.url))).update(readFileSync(new URL(`./patches${extname(import.meta.url)}`, import.meta.url))).digest('hex').slice(0, 8)}`;

  const originOf = (file: string): Origin | undefined => {
    for (const c of host.components().values()) if (file.startsWith(c.dir + sep)) return { root: 'c', bundle: c.name, dir: c.dir, file };
    return undefined;
  };

  const urlFor = (origin: Origin): string => {
    const path = relative(origin.dir, origin.file).split(sep).join('/');
    if (origin.root === 'o') return `/m/o/${origin.bundle}/${path}`;
    if (origin.root === 'l') return `/m/l/${origin.bundle}/${path}?b=${baseStamp}`;
    return `/m/c/${origin.bundle}/${path}?v=${versionOf(origin.file)}`;
  };

  /** A bundle's main file: what `c/name` or `lightning/name` imports. */
  const main = (dir: string, name: string) => ['.js', '.ts', '.css', '.html'].map((ext) => join(dir, name + ext)).find(isFile);

  function resolveImport(specifier: string, from: Origin, names: string[]): string {
    const scoped = specifier.endsWith('?scoped=true');
    const spec = specifier.replace(/\?scoped=true$/, '');
    if (spec === 'lwc' || spec.endsWith('@lwc/engine-core')) return '/engine/lwc.js';
    // A URL of this server already.
    if (spec.startsWith('/')) return spec;
    if (spec.startsWith('.')) {
      const path = resolve(dirname(from.file), spec);
      const file = [path, `${path}.js`, `${path}.ts`, join(path, 'index.js')].find(isFile);
      // The compiler imports a template and stylesheets whether or not the bundle has them.
      if (!file || !file.startsWith(from.dir + sep)) {
        if (/\.(css|html)$/.test(spec)) return EMPTY;
        throw new CompileError({ file: from.file, message: `no file ${spec} in ${from.bundle}` });
      }
      return urlFor({ ...from, file }) + (scoped ? '&scoped=true' : '');
    }
    const [namespace, ...rest] = spec.split('/');
    const name = rest.join('/');
    const none = () => new CompileError({ file: from.file, message: `no module named ${spec} in the project's source` });
    if (namespace === 'c') {
      const component = host.components().get(name);
      const file = component && main(component.dir, name);
      if (!component || !file) throw none();
      return urlFor({ root: 'c', bundle: name, dir: component.dir, file });
    }
    if (namespace === 'lightning') {
      if (!segments(rest) || !rest.length) throw new CompileError({ file: from.file, message: `no module named ${spec}` });
      if (isFile(join(OWN, `${name}.js`))) return `/client/lightning/${name}.js`;
      const bundle = rest[0]!;
      const own = rest.length === 1 ? main(ownDir(bundle), bundle) : undefined;
      if (own) return urlFor({ root: 'o', bundle, dir: ownDir(bundle), file: own });
      const dir = join(LIGHTNING, bundle);
      const file = rest.length > 1 ? [join(LIGHTNING, `${name}.js`), join(LIGHTNING, name)].find(isFile) : main(dir, bundle);
      if (file) return urlFor({ root: 'l', bundle, dir, file });
    }
    if (namespace === '@salesforce' || namespace === 'assert') return `/m/v/${spec}`;
    return `/m/n/${spec}${names.length ? `?names=${names.join(',')}` : ''}`;
  }

  /** The names an import statement asks for, so a stand-in module can export them. */
  const namesOf = (statement: string): string[] => {
    const braces = /\{([^}]*)\}/.exec(statement)?.[1];
    return braces ? braces.split(',').map((s) => s.trim().split(/\s+as\s+/)[0]!).filter((s) => s && s !== 'default') : [];
  };

  function rewrite(code: string, from: Origin): string {
    const [imports] = parse(code);
    let out = '';
    let done = 0;
    for (const found of imports) {
      if (!found.n) continue;
      const url = resolveImport(found.n, from, namesOf(code.slice(found.ss, found.se)));
      // A dynamic import's range holds the quotes, a static one's does not.
      const quoted = found.d >= 0;
      out += code.slice(done, found.s) + (quoted ? JSON.stringify(url) : url);
      done = found.e;
    }
    out += code.slice(done);
    return out.replace(/import\.meta\.env\.SSR/g, 'false');
  }

  function compiled(origin: Origin, scoped: boolean): string {
    const input = { file: origin.file, name: origin.bundle, namespace: origin.root === 'c' ? 'c' : 'lightning', scoped };
    const code = origin.root === 'l' ? compileCached(input, host.cacheDir) : compileFile(input);
    return rewrite(code, origin);
  }

  /** The box shown for a `lightning-*` component nobody publishes, and the stand-in for any other module that is not there. */
  function missing(specifier: string, names: string[]): string {
    const [namespace, name = ''] = specifier.split('/');
    if (namespace === 'lightning' && !names.length && !/Api$|^graphql$/.test(name)) {
      const tag = `lightning-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
      return [
        `import Unavailable from '/m/o/unavailable/unavailable.js';`,
        `export default class extends Unavailable {`,
        `  get tag() { return ${JSON.stringify(tag)}; }`,
        `}`,
      ].join('\n');
    }
    const exports = names.map((n) => `export const ${n} = gapAdapter(${JSON.stringify(`${specifier}.${n}`)});`).join('\n');
    return `import { gapAdapter } from '/client/gap.js';\n${exports}\nexport default gapAdapter(${JSON.stringify(specifier)});`;
  }

  const check = (file: string): CompileProblem | undefined => {
    const origin = originOf(file);
    if (!origin || !/\.(js|ts|html|css)$/.test(file)) return undefined;
    try {
      compiled(origin, file.endsWith('.scoped.css'));
      return undefined;
    } catch (err) {
      // Whatever else a half-written file makes the compiler or the file system throw is a problem of that file too.
      return err instanceof CompileError ? err.problem : { file, message: (err as Error).message };
    }
  };

  return {
    ready: init,
    urlOf(name) {
      const component = host.components().get(name);
      const file = component && main(component.dir, name);
      return file ? urlFor({ root: 'c', bundle: name, dir: component!.dir, file }) : undefined;
    },
    bump(file) {
      const origin = originOf(file);
      if (!origin) return undefined;
      const from = urlFor(origin);
      versions.set(file, versionOf(file) + 1);
      return { from, to: urlFor(origin) };
    },
    check,
    checkBundle: (dir) => bundleFiles(dir).flatMap((file) => check(file) ?? []),
    isStandIn: (module) => resolveImport(module, { root: 'c', bundle: '', dir: '', file: '' }, []).startsWith('/m/n/'),
    serve(url) {
      const [, , kind, ...rest] = url.pathname.split('/');
      if (kind === 'empty.js') return { code: 'export default undefined;', immutable: true };
      const names = segments(rest);
      if (!names) return undefined;
      const path = names.join('/');
      if (kind === 'o') {
        const [bundle = '', ...inside] = names;
        const dir = ownDir(bundle);
        const file = join(dir, ...inside);
        if (!file.startsWith(dir + sep) || !isFile(file)) return undefined;
        return { code: rewrite(compileFile({ file, name: bundle, namespace: 'lightning' }), { root: 'o', bundle, dir, file }), immutable: false };
      }
      if (kind === 'v') {
        const code = path.startsWith('@salesforce/') ? virtualModule(path, host.facts()) : published(path);
        return code === undefined ? undefined : { code, immutable: false };
      }
      if (kind === 'n') return { code: missing(path, url.searchParams.get('names')?.split(',').filter((n) => /^[\w$]+$/.test(n)) ?? []), immutable: false };
      if (kind !== 'c' && kind !== 'l' && kind !== 'b') return undefined;
      const [bundle = '', ...inside] = names;
      // A base component by its name, for the server's own client code: the URL compiled modules import, so one module.
      if (kind === 'b') {
        const dir = join(LIGHTNING, bundle);
        const file = main(dir, bundle);
        if (!file) return undefined;
        const at = JSON.stringify(urlFor({ root: 'l', bundle, dir, file }));
        return { code: `export * from ${at};\nexport { default } from ${at};`, immutable: false };
      }
      const dir = kind === 'c' ? host.components().get(bundle)?.dir : join(LIGHTNING, bundle);
      if (!dir) return undefined;
      const file = resolve(dir, ...inside);
      if (!file.startsWith(resolve(dir) + sep) || !isFile(file)) return undefined;
      const origin: Origin = { root: kind, bundle, dir, file };
      const icons = kind === 'l' && isIconLibrary(file) ? iconLibrary(file, host.cacheDir, baseStamp, '/engine/lwc.js') : undefined;
      if (icons) return { code: icons, immutable: true };
      try {
        return { code: compiled(origin, url.searchParams.get('scoped') === 'true'), immutable: kind === 'l' };
      } catch (err) {
        if (err instanceof CompileError) host.broken(err.problem);
        throw err;
      }
    },
  };
}
