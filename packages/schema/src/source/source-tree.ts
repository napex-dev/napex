// The one reader of a source folder: it walks the folder once, skips node_modules and dot folders, follows links, and hands out files by metadata kind, read when asked (docs/explanation/design/project.md).

import { readFileSync, readdirSync, realpathSync, statSync, type Dirent } from 'node:fs';
import { basename, dirname, join, sep } from 'node:path';
import { parseXml, type XmlNode } from './xml.ts';

interface Place {
  suffix: string;
  folder?: string;
  ofObject?: true;
}

const KINDS = {
  class: [{ suffix: '.cls' }],
  trigger: [{ suffix: '.trigger' }],
  page: [{ suffix: '.page' }],
  dataWeave: [{ suffix: '.dwl' }],
  component: [{ suffix: '.component' }],
  lightningComponent: [{ suffix: '.js-meta.xml' }],
  labels: [{ suffix: '.labels-meta.xml' }, { suffix: '.labels' }],
  label: [{ suffix: '.label-meta.xml' }],
  translations: [{ suffix: '.translation-meta.xml', folder: 'translations' }, { suffix: '.translation', folder: 'translations' }],
  flow: [{ suffix: '.flow-meta.xml' }, { suffix: '.flow', folder: 'flows' }],
  workflow: [{ suffix: '.workflow-meta.xml', folder: 'workflows' }, { suffix: '.workflow', folder: 'workflows' }],
  assignmentRules: [{ suffix: '.assignmentRules-meta.xml', folder: 'assignmentRules' }, { suffix: '.assignmentRules', folder: 'assignmentRules' }],
  autoResponseRules: [{ suffix: '.autoResponseRules-meta.xml', folder: 'autoResponseRules' }, { suffix: '.autoResponseRules', folder: 'autoResponseRules' }],
  escalationRules: [{ suffix: '.escalationRules-meta.xml', folder: 'escalationRules' }, { suffix: '.escalationRules', folder: 'escalationRules' }],
  entitlementProcess: [{ suffix: '.entitlementProcess-meta.xml', folder: 'entitlementProcesses' }, { suffix: '.entitlementProcess', folder: 'entitlementProcesses' }],
  sharingRules: [{ suffix: '.sharingRules-meta.xml', folder: 'sharingRules' }, { suffix: '.sharingRules', folder: 'sharingRules' }],
  duplicateRule: [{ suffix: '.duplicateRule-meta.xml', folder: 'duplicateRules' }, { suffix: '.duplicateRule', folder: 'duplicateRules' }],
  matchingRule: [{ suffix: '.matchingRule-meta.xml', folder: 'matchingRules' }, { suffix: '.matchingRule', folder: 'matchingRules' }],
  leadConvertSetting: [{ suffix: '.LeadConvertSetting-meta.xml', folder: 'LeadConvertSettings' }, { suffix: '.LeadConvertSetting', folder: 'LeadConvertSettings' }],
  globalValueSet: [{ suffix: '.globalValueSet-meta.xml', folder: 'globalValueSets' }],
  customMetadata: [{ suffix: '.md-meta.xml', folder: 'customMetadata' }],
  settings: [{ suffix: '.settings-meta.xml', folder: 'settings' }],
  featureParameter: [{ suffix: '.featureParameterBoolean-meta.xml' }, { suffix: '.featureParameterInteger-meta.xml' }, { suffix: '.featureParameterDate-meta.xml' }],
  cachePartition: [{ suffix: '.cachePartition-meta.xml' }],
  emailTemplate: [{ suffix: '.email-meta.xml' }],
  emailFolder: [{ suffix: '.emailFolder-meta.xml' }],
  profile: [{ suffix: '.profile-meta.xml' }],
  retrievedProfile: [{ suffix: '.profile', folder: 'profiles' }],
  permissionSet: [{ suffix: '.permissionset-meta.xml' }],
  mutingPermissionSet: [{ suffix: '.mutingpermissionset-meta.xml' }],
  permissionSetGroup: [{ suffix: '.permissionsetgroup-meta.xml' }],
  customPermission: [{ suffix: '.customPermission-meta.xml' }],
  group: [{ suffix: '.group-meta.xml' }],
  queue: [{ suffix: '.queue-meta.xml' }],
  role: [{ suffix: '.role-meta.xml' }],
  site: [{ suffix: '.site-meta.xml' }],
  experienceSite: [{ suffix: '.digitalExperienceConfig-meta.xml' }],
  staticResource: [{ suffix: '.resource-meta.xml' }],
  object: [{ suffix: '.object-meta.xml' }, { suffix: '.object', folder: 'objects' }],
  recordType: [{ suffix: '.recordType-meta.xml', folder: 'recordTypes', ofObject: true }],
  compactLayout: [{ suffix: '.compactLayout-meta.xml', folder: 'compactLayouts', ofObject: true }],
  layout: [{ suffix: '.layout-meta.xml' }, { suffix: '.layout', folder: 'layouts' }],
  tab: [{ suffix: '.tab-meta.xml' }, { suffix: '.tab', folder: 'tabs' }],
} satisfies Record<string, readonly Place[]>;

export type SourceKind = keyof typeof KINDS;

export interface SourceFile {
  readonly path: string;
  readonly fileName: string;
  readonly name: string;
  readonly folder: string;
  text(): string;
  xml(): XmlNode;
  stamp(): string | undefined;
  sibling(fileName: string): SourceFile | undefined;
  siblingNames(): readonly string[];
  siblingFolders(): readonly string[];
  bytes(): Uint8Array;
}

interface ObjectSource {
  name: string;
  retrieved?: SourceFile;
  meta?: SourceFile;
  fields: readonly SourceFile[];
  recordTypes: readonly SourceFile[];
  fieldSets: readonly SourceFile[];
  validationRules: readonly SourceFile[];
  sharingReasons: readonly SourceFile[];
}

interface TranslationSource {
  name: string;
  files: readonly SourceFile[];
}

export interface SourceTree {
  readonly root: string;
  readonly exists: boolean;
  files(kind: SourceKind): readonly SourceFile[];
  objects(): readonly ObjectSource[];
  objectTranslations(): readonly TranslationSource[];
}

interface Folder {
  name: string;
  path: string;
  entries: (string | Folder)[];
}

interface Disk {
  read(path: string): string;
  bytes?(path: string): Uint8Array;
  stamp(path: string): string | undefined;
}

const skipped = (folder: string): boolean => folder === 'node_modules' || folder.startsWith('.');

const fileNames = (folder: Folder): string[] => folder.entries.filter((e): e is string => typeof e === 'string');
const subfolders = (folder: Folder): Folder[] => folder.entries.filter((e): e is Folder => typeof e !== 'string');

class File implements SourceFile {
  readonly path: string;
  readonly fileName: string;
  readonly name: string;
  private readonly disk: Disk;
  private readonly parent: Folder;

  constructor(disk: Disk, parent: Folder, fileName: string, suffix = '', object?: string) {
    this.disk = disk;
    this.parent = parent;
    this.fileName = fileName;
    this.path = join(parent.path, fileName);
    const bare = fileName.slice(0, fileName.length - suffix.length);
    this.name = object ? `${object}.${bare}` : bare;
  }

  get folder(): string {
    return this.parent.name;
  }

  text(): string {
    return this.disk.read(this.path);
  }

  xml(): XmlNode {
    return parseXml(this.text(), this.path);
  }

  bytes(): Uint8Array {
    return this.disk.bytes?.(this.path) ?? new TextEncoder().encode(this.text());
  }

  siblingNames(): readonly string[] {
    return fileNames(this.parent);
  }

  siblingFolders(): readonly string[] {
    return subfolders(this.parent).map((f) => f.name);
  }

  stamp(): string | undefined {
    return this.disk.stamp(this.path);
  }

  sibling(fileName: string): SourceFile | undefined {
    return this.parent.entries.includes(fileName) ? new File(this.disk, this.parent, fileName) : undefined;
  }
}

function treeOf(root: string, disk: Disk, walk: () => Folder | undefined): SourceTree {
  let walked: { top: Folder | undefined } | undefined;
  const top = (): Folder | undefined => (walked ??= { top: walk() }).top;
  let all: { folder: Folder; above: string; fileName: string }[] | undefined;
  const everyFile = () => {
    if (all) return all;
    const out: { folder: Folder; above: string; fileName: string }[] = [];
    const visit = (folder: Folder, above: string) => {
      for (const e of folder.entries) {
        if (typeof e === 'string') out.push({ folder, above, fileName: e });
        else visit(e, folder.name);
      }
    };
    const from = top();
    if (from) visit(from, '');
    return (all = out);
  };
  const foldersNamed = (name: string, folder = top(), out: Folder[] = []): Folder[] => {
    for (const sub of folder ? subfolders(folder) : []) {
      if (sub.name === name) out.push(sub);
      else foldersNamed(name, sub, out);
    }
    return out;
  };
  const byKind = new Map<SourceKind, SourceFile[]>();
  const ending = (folder: Folder | undefined, ...suffixes: string[]): SourceFile[] =>
    folder
      ? fileNames(folder).flatMap((fileName) => {
          const suffix = suffixes.find((s) => fileName.endsWith(s));
          return suffix ? [new File(disk, folder, fileName, suffix)] : [];
        })
      : [];
  const empty = { fields: [], recordTypes: [], fieldSets: [], validationRules: [], sharingReasons: [] };

  return {
    root,
    get exists() {
      return top() !== undefined;
    },
    files(kind) {
      let found = byKind.get(kind);
      if (!found) {
        const places: readonly Place[] = KINDS[kind];
        found = everyFile().flatMap(({ folder, above, fileName }) => {
          const place = places.find((p) => fileName.endsWith(p.suffix) && (p.folder === undefined || p.folder === folder.name));
          return place ? [new File(disk, folder, fileName, place.suffix, place.ofObject && above)] : [];
        });
        byKind.set(kind, found);
      }
      return found;
    },
    objects() {
      return foldersNamed('objects').flatMap((dir) => [
        ...ending(dir, '.object').map((file): ObjectSource => ({ name: file.name, retrieved: file, ...empty })),
        ...subfolders(dir).map((folder): ObjectSource => {
          const child = (name: string) => subfolders(folder).find((f) => f.name === name);
          const metaName = `${folder.name}.object-meta.xml`;
          return {
            name: folder.name,
            meta: folder.entries.includes(metaName) ? new File(disk, folder, metaName, '.object-meta.xml') : undefined,
            fields: ending(child('fields'), '.field-meta.xml'),
            recordTypes: ending(child('recordTypes'), '.recordType-meta.xml'),
            fieldSets: ending(child('fieldSets'), '.fieldSet-meta.xml'),
            validationRules: ending(child('validationRules'), '.validationRule-meta.xml', '.validationRule'),
            sharingReasons: ending(child('sharingReasons'), '.sharingReason-meta.xml'),
          };
        }),
      ]);
    },
    objectTranslations() {
      return foldersNamed('objectTranslations').flatMap((dir) =>
        dir.entries.flatMap((e): TranslationSource[] => {
          if (typeof e !== 'string') return [{ name: e.name, files: ending(e, '.objectTranslation-meta.xml', '.fieldTranslation-meta.xml') }];
          if (!e.endsWith('.objectTranslation')) return [];
          const file = new File(disk, dir, e, '.objectTranslation');
          return [{ name: file.name, files: [file] }];
        }),
      );
    },
  };
}

const onDisk: Disk = {
  read: (path) => readFileSync(path, 'utf8'),
  bytes: (path) => readFileSync(path),
  stamp: (path) => {
    const st = statSync(path);
    return `${st.mtimeMs}|${st.size}`;
  },
};

function isFolder(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

function walkDisk(name: string, path: string, real: readonly string[]): Folder {
  const entries: (string | Folder)[] = [];
  const own = real.at(-1)!;
  for (const e of readdirSync(path, { withFileTypes: true }) as Dirent[]) {
    const link = e.isSymbolicLink();
    const folder = e.isDirectory() || (link && isFolder(join(path, e.name)));
    if (!folder) entries.push(e.name);
    else if (!skipped(e.name)) {
      const target = link ? realpathSync(join(path, e.name)) : join(own, e.name);
      const within = target.endsWith(sep) ? target : target + sep;
      if (link && real.some((r) => r === target || r.startsWith(within))) continue;
      entries.push(walkDisk(e.name, join(path, e.name), [...real, target]));
    }
  }
  return { name, path, entries };
}

export function diskTree(root: string): SourceTree {
  return treeOf(root, onDisk, () => (isFolder(root) ? walkDisk(basename(root), root, [realpathSync(root)]) : undefined));
}

export function diskFile(path: string): SourceFile {
  const folder = dirname(path);
  const entries = { includes: (fileName: string) => statSync(join(folder, fileName), { throwIfNoEntry: false }) !== undefined };
  return new File(onDisk, { name: basename(folder), path: folder, entries: entries as Folder['entries'] }, basename(path));
}

export function memoryTree(files: Readonly<Record<string, string>>, root = '/memory'): SourceTree {
  const texts = new Map(Object.entries(files).map(([path, text]) => [join(root, path), text]));
  const read = (path: string): string => {
    const text = texts.get(path);
    if (text === undefined) throw new Error(`no such file: ${path}`);
    return text;
  };
  const walk = (): Folder => {
    const top: Folder = { name: basename(root), path: root, entries: [] };
    const paths = Object.keys(files).map((p) => p.split('/')).sort((a, b) => {
      const at = a.findIndex((part, i) => part !== b[i]);
      return at < 0 ? a.length - b.length : a[at]! < (b[at] ?? '') ? -1 : 1;
    });
    for (const parts of paths) {
      const fileName = parts.pop()!;
      if (parts.some(skipped)) continue;
      let folder = top;
      for (const part of parts) {
        let next = subfolders(folder).find((f) => f.name === part);
        if (!next) folder.entries.push((next = { name: part, path: join(folder.path, part), entries: [] }));
        folder = next;
      }
      if (fileName) folder.entries.push(fileName);
    }
    return top;
  };
  return treeOf(root, { read, stamp: () => undefined }, walk);
}
