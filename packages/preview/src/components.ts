// The Lightning web components of the project's source folders: each bundle and what its meta file declares.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

export interface MetaProperty {
  name: string;
  type?: string;
  label?: string;
  default?: string;
  options?: string[];
}

export interface Component {
  /** The bundle's folder name: `invoiceList`, as `c/invoiceList` imports it. */
  name: string;
  dir: string;
  /** Has markup or a LightningElement class: what can be shown. A bundle without is a module others import. */
  visual: boolean;
  label: string;
  description: string;
  exposed: boolean;
  targets: string[];
  /** The objects the meta file limits record pages to. */
  objects: string[];
  properties: MetaProperty[];
  apiVersion?: number;
}

/** Every `lwc/<name>/` folder below the source roots, by name; a later folder of a name replaces an earlier one. */
export function findComponents(roots: readonly string[]): Map<string, Component> {
  const out = new Map<string, Component>();
  for (const root of roots) walk(root, out);
  return new Map([...out].sort(([a], [b]) => a.localeCompare(b)));
}

function walk(dir: string, out: Map<string, Component>): void {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (!e.isDirectory() || e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const path = join(dir, e.name);
    if (e.name !== 'lwc') walk(path, out);
    else {
      for (const bundle of readdirSync(path, { withFileTypes: true })) {
        if (!bundle.isDirectory() || bundle.name.startsWith('__') || bundle.name.startsWith('.')) continue;
        const component = readComponent(join(path, bundle.name));
        if (component) out.set(component.name, component);
      }
    }
  }
}

export function readComponent(dir: string): Component | undefined {
  const name = basename(dir);
  const read = (file: string) => (existsSync(join(dir, file)) ? readFileSync(join(dir, file), 'utf8') : undefined);
  const js = read(`${name}.js`) ?? read(`${name}.ts`);
  const meta = read(`${name}.js-meta.xml`) ?? '';
  const html = existsSync(join(dir, `${name}.html`));
  if (js === undefined && !html && !existsSync(join(dir, `${name}.css`))) return undefined;
  const xml = meta.replace(/<!--[\s\S]*?-->/g, '');
  const tag = (t: string) => unescape(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`).exec(xml)?.[1]?.trim() ?? '');
  const all = (t: string) => [...xml.matchAll(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`, 'g'))].map((m) => unescape(m[1]!.trim()));
  const version = Number(tag('apiVersion'));
  return {
    name,
    dir,
    visual: html || /extends\s+(LightningElement|LightningModal|NavigationMixin)\b/.test(js ?? ''),
    label: tag('masterLabel'),
    description: tag('description'),
    exposed: tag('isExposed') === 'true',
    targets: all('target'),
    objects: [...new Set(all('object'))],
    properties: metaProperties(xml),
    ...(version && { apiVersion: version }),
  };
}

function metaProperties(xml: string): MetaProperty[] {
  const out = new Map<string, MetaProperty>();
  for (const m of xml.matchAll(/<property\s([^>]*?)\/?>/g)) {
    const attrs = Object.fromEntries([...m[1]!.matchAll(/(\w+)="([^"]*)"/g)].map((a) => [a[1]!, unescape(a[2]!)]));
    if (!attrs.name) continue;
    const options = attrs.datasource && !attrs.datasource.startsWith('apex://') ? attrs.datasource.split(',').map((s) => s.trim()) : undefined;
    out.set(attrs.name, { ...out.get(attrs.name), name: attrs.name, type: attrs.type, label: attrs.label, default: attrs.default, ...(options && { options }) });
  }
  return [...out.values()];
}

function unescape(s: string): string {
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  return s.replace(/&(amp|lt|gt|quot|apos);/g, (_, n: string) => named[n]!);
}
