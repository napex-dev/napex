// The layouts of the project's source, read as files: which page layout and compact layout a user's record shows, and the record types a profile lists.
// What source does not say (an unassigned layout among several, the system compact layout) is a Gap.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { childText, childrenNamed, layerProfiles, parseXml, type SObjectSchema, type XmlNode } from '@napex/mirror';
import type { OpenedProject } from '../open.ts';
import { gap, type Ui } from './context.ts';

export interface Layouts {
  /** The field paths of the layout (`Name`, `Owner.Name`). */
  fieldsOf(ui: Ui, d: SObjectSchema, layoutType: string, recordTypeId: string | undefined): string[][];
  /** The page layout itself, for getRecordCreateDefaults. */
  pageLayout(ui: Ui, d: SObjectSchema, recordTypeId: string | undefined): XmlNode;
  /** By lowercase developer name, as the user's profile in source lists them; undefined when it does not. */
  recordTypeVisibility(ui: Ui, object: string): Map<string, { visible: boolean; isDefault: boolean }> | undefined;
}

/** Profile names whose metadata name differs. */
const PROFILE_FILES: { [name: string]: string } = { 'system administrator': 'admin', 'standard user': 'standard' };

export function projectLayouts(project: OpenedProject): Layouts {
  let files: Map<string, string> | undefined;
  /** Every layout, compact layout, object and record type file of the source, by lowercase file name. */
  const fileNamed = (name: string): string | undefined => {
    if (!files) {
      files = new Map();
      for (const { tree } of project.sources) {
        for (const entry of readdirSync(tree.root, { recursive: true, withFileTypes: true })) {
          if (!entry.isFile() || !/\.(layout|compactLayout|object|recordType)(-meta\.xml)?$/.test(entry.name)) continue;
          const folder = /\.(compactLayout|recordType)-meta\.xml$/.test(entry.name) ? `${entry.parentPath.split(/[/\\]/).at(-2)}/` : '';
          files.set(decodeURIComponent(`${folder}${entry.name}`).toLowerCase(), join(entry.parentPath, entry.name));
        }
      }
    }
    return files.get(name.toLowerCase());
  };
  const read = (path: string): XmlNode => parseXml(readFileSync(path, 'utf8'));

  const profile = (ui: Ui) => {
    const name = ui.access.profile()?.name.toLowerCase();
    return name === undefined ? undefined : layerProfiles(project.sources, ['profile', 'retrievedProfile']).find((p) => p.name.toLowerCase() === (PROFILE_FILES[name] ?? name));
  };

  const recordTypeName = (d: SObjectSchema, id: string | undefined): string | undefined => d.recordTypes?.find((r) => !r.master && r.id === id)?.developerName;

  const pageLayout: Layouts['pageLayout'] = (ui, d, recordTypeId) => {
    const type = recordTypeName(d, recordTypeId);
    const assigned = profile(ui)
      ?.entries('layoutAssignments', 'layout')
      .filter((a) => a.layout!.toLowerCase().startsWith(`${d.name.toLowerCase()}-`));
    const named = assigned?.find((a) => (a.recordType?.split('.')[1] ?? '').toLowerCase() === (type ?? '').toLowerCase()) ?? assigned?.find((a) => !a.recordType);
    let path = named && fileNamed(`${decodeURIComponent(named.layout!)}.layout-meta.xml`);
    if (!named) {
      fileNamed('');
      const own = [...files!].filter(([name]) => name.startsWith(`${d.name.toLowerCase()}-`) && /\.layout(-meta\.xml)?$/.test(name));
      if (own.length === 1) {
        ui.warn(`the source assigns no page layout of ${d.name} to the user's profile: the only one there is, is used`);
        path = own[0]![1];
      }
    }
    if (!path) gap(ui, `the page layout of ${d.name}${type ? ` (${type})` : ''}: the source holds no layout assigned to the user's profile, nor a single one`);
    return read(path!);
  };

  const compactLayout = (ui: Ui, d: SObjectSchema, recordTypeId: string | undefined): XmlNode => {
    const assignedIn = (path: string | undefined) => (path ? childText(read(path), 'compactLayoutAssignment') : undefined);
    const type = recordTypeName(d, recordTypeId);
    const name = (type ? assignedIn(fileNamed(`${d.name}/${type}.recordType-meta.xml`)) : undefined) ?? assignedIn(fileNamed(`${d.name}.object-meta.xml`)) ?? assignedIn(fileNamed(`${d.name}.object`));
    const path = name && name !== 'SYSTEM' ? fileNamed(`${d.name}/${name}.compactLayout-meta.xml`) : undefined;
    if (!path) gap(ui, `the compact layout of ${d.name}: the source holds none assigned to the object`);
    return read(path!);
  };

  return {
    fieldsOf(ui, d, layoutType, recordTypeId) {
      let names: string[];
      if (layoutType === 'Compact') names = childrenNamed(compactLayout(ui, d, recordTypeId), 'fields').map((f) => f.text.trim());
      else if (layoutType === 'Full') {
        names = childrenNamed(pageLayout(ui, d, recordTypeId), 'layoutSections')
          .flatMap((s) => childrenNamed(s, 'layoutColumns'))
          .flatMap((c) => childrenNamed(c, 'layoutItems'))
          .flatMap((i) => childText(i, 'field') ?? []);
      } else return gap(ui, `the layout type ${layoutType}`);
      return names.flatMap((name) => {
        const field = d.fields.find((f) => f.name.toLowerCase() === name.toLowerCase());
        if (!field) return [];
        // A lookup on a layout brings the parent's name, as the record's layout shows it.
        const parent = field.relationshipName && field.referenceTo?.some((t) => ui.ctx.sobject(t)?.fields.some((f) => f.name === 'Name'));
        return parent ? [[field.name], [field.relationshipName!, 'Name']] : [[field.name]];
      });
    },
    pageLayout,
    recordTypeVisibility(ui, object) {
      const listed = profile(ui)
        ?.entries('recordTypeVisibilities', 'recordType')
        .filter((e) => e.recordType?.toLowerCase().startsWith(`${object.toLowerCase()}.`));
      return listed?.length ? new Map(listed.map((e) => [e.recordType!.split('.')[1]!.toLowerCase(), { visible: e.visible === 'true', isDefault: e.default === 'true' }])) : undefined;
    },
  };
}
