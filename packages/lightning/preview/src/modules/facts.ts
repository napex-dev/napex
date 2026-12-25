// What the project's source and flags say of the things a component imports from `@salesforce/*`: labels, static resources, the running user, permissions and locale.

import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { OpenedProject } from '@napex/project';
import { RUNNING_USER_ID } from '@napex/org/records';
import { i18nOf, type I18n } from './locale.ts';

export interface StaticResource {
  path: string;
  folder: boolean;
}

export interface Facts {
  label(name: string): string | undefined;
  resource(name: string): StaticResource | undefined;
  userId: string;
  hasCustomPermission(name: string): boolean;
  i18n: I18n;
}

export function factsOf(project: OpenedProject): Facts {
  const resources = staticResources(project.sources.map((s) => s.tree.root));
  const permissions = new Set(
    project
      .setupRecords(RUNNING_USER_ID)
      .filter((set) => set.sobject === 'CustomPermission')
      .flatMap((set) => (set.rows as Record<string, unknown>[]).map((r) => String(r.DeveloperName).toLowerCase())),
  );
  return {
    label(name) {
      const [namespace, ...rest] = name.split('.');
      const own = namespace!.toLowerCase() === 'c' ? rest.join('.') : name;
      return project.labels.get(own.toLowerCase());
    },
    resource: (name) => resources.get(name.toLowerCase()),
    userId: RUNNING_USER_ID,
    hasCustomPermission: (name) => permissions.has(name.replace(/^c__/, '').toLowerCase()),
    i18n: i18nOf(project.user?.locale, project.user?.timeZone, project.user?.currency),
  };
}

function staticResources(roots: readonly string[]): Map<string, StaticResource> {
  const out = new Map<string, StaticResource>();
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (!e.isDirectory() || e.name === 'node_modules' || e.name.startsWith('.')) continue;
      const path = join(dir, e.name);
      if (e.name !== 'staticresources') walk(path);
      else {
        for (const file of readdirSync(path)) {
          if (file.startsWith('.') || file.endsWith('.resource-meta.xml')) continue;
          const full = join(path, file);
          const folder = statSync(full).isDirectory();
          out.set((folder ? file : file.replace(/\.[^.]+$/, '')).toLowerCase(), { path: full, folder });
        }
      }
    }
  };
  for (const root of roots) if (existsSync(root)) walk(root);
  return out;
}
