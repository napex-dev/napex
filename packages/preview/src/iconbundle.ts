// Serves a base icon library as one module: each category imports a template per icon, close to a thousand requests that hold back every icon on the first load.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { compileCached } from './compile.ts';

/** The module of `lightning-base-components` that imports a category's icons. */
export const isIconLibrary = (file: string): boolean => /[\\/]iconSvgTemplates\w*[\\/]buildTemplates[\\/]templates\.js$/.test(file);

const IMPORT = /^import\s*\{\s*default as (\w+)\s*\}\s*from\s*'(\.\/[\w/-]+\.html)';$/gm;
/** What a compiled template imports: stylesheets it does not have, and the engine. */
const TEMPLATE_IMPORT = /^import (?:(\w+) from "[^"]*"|\{([^}]*)\} from "lwc");$/gm;

/** One template as an expression, and the names it needs of the engine; undefined for a shape this does not know. */
function inline(code: string, needed: Set<string>): string | undefined {
  const body = code
    .replace(TEMPLATE_IMPORT, (_, stylesheet: string | undefined, names: string | undefined) => {
      if (names) for (const name of names.split(',')) needed.add(name.trim());
      return stylesheet ? `const ${stylesheet} = undefined;` : '';
    })
    .replace(/^\/\/# sourceMappingURL=.*$/m, '')
    .replace(/^export default (registerTemplate\(tmpl\));$/m, 'const registered = $1;');
  return /^(import|export)\b/m.test(body) || !body.includes('const registered') ? undefined : `(() => {${body}\nreturn registered;})()`;
}

/** The library with its templates inside it, or undefined when it cannot be put together and is served as published. */
export function iconLibrary(file: string, cacheDir: string, stamp: string, engine: string): string | undefined {
  const held = join(cacheDir, `icons-${stamp}-${file.split(/[\\/]/).at(-3)}.js`);
  try {
    return readFileSync(held, 'utf8');
  } catch {
    // Not built yet.
  }
  const needed = new Set<string>();
  let failed = false;
  const body = readFileSync(file, 'utf8').replace(IMPORT, (_, name: string, path: string) => {
    const template = resolve(dirname(file), path);
    const code = compileCached({ file: template, name: 'iconSvgTemplates', namespace: 'lightning' }, cacheDir);
    const made = inline(code, needed);
    failed ||= !made;
    return `const ${name} = ${made};`;
  });
  if (failed || /^import\b/m.test(body)) return undefined;
  const made = `import { ${[...needed].join(', ')} } from '${engine}';\n${body}`;
  try {
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(`${held}.tmp`, made);
    renameSync(`${held}.tmp`, held);
  } catch {
    // Only the next start is slower.
  }
  return made;
}
