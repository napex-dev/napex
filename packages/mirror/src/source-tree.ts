// The one reader of a source folder: it walks the folder once, skips node_modules and dot folders, follows links, and hands out files by metadata kind, read when asked (docs/explanation/design/project.md).

import { readFileSync, readdirSync, realpathSync, statSync, type Dirent } from 'node:fs';
import { basename, dirname, join, sep } from 'node:path';
import { parseXml, type XmlNode } from './xml.ts';

/** Where a file of a kind lies: its name ends with `suffix`, and it is directly in a folder named `folder` when one is named (anywhere else in the folder otherwise). */
interface Place {
  suffix: string;
  folder?: string;
}

/** The files of each metadata kind: source format (`.x-meta.xml`) and, where a project may keep it, the Metadata API's (`.x`). */
const KINDS = {
  class: [{ suffix: '.cls' }],
  trigger: [{ suffix: '.trigger' }],
  page: [{ suffix: '.page' }],
  component: [{ suffix: '.component' }],
  labels: [{ suffix: '.labels-meta.xml' }, { suffix: '.labels' }],
  // The metadata type is the file's suffix, so a project may keep a flow in another folder, such as `customMetadata/`.
  flow: [{ suffix: '.flow-meta.xml' }, { suffix: '.flow', folder: 'flows' }],
  workflow: [{ suffix: '.workflow-meta.xml', folder: 'workflows' }, { suffix: '.workflow', folder: 'workflows' }],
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
} satisfies Record<string, readonly Place[]>;

export type SourceKind = keyof typeof KINDS;

/** One file of a source folder. Nothing is read before it is asked for, and nothing read is kept. */
export interface SourceFile {
  /** The full path. */
  readonly path: string;
  readonly fileName: string;
  /** The file name without its kind's suffix. */
  readonly name: string;
  /** The name of the folder the file is in. */
  readonly folder: string;
  text(): string;
  xml(): XmlNode;
  /** Changes when the file does, for caches kept by path (docs/explanation/design/language.md); undefined where the text cannot be told apart by it, so nothing may be kept. */
  stamp(): string | undefined;
  /** The file of this name beside this one (`X.cls-meta.xml` beside `X.cls`). */
  sibling(fileName: string): SourceFile | undefined;
  /** The names of the files in this file's folder. */
  siblingNames(): readonly string[];
  /** The content as bytes, for a file that need not be text. */
  bytes(): Uint8Array;
}

/** What `objects/` holds of one object in one place: a folder of files (source format), or one `.object` file (Metadata API format) with everything inside it. */
export interface ObjectSource {
  name: string;
  /** The `.object` file. */
  retrieved?: SourceFile;
  /** The `<Object>.object-meta.xml` of the object's folder. */
  meta?: SourceFile;
  fields: readonly SourceFile[];
  recordTypes: readonly SourceFile[];
  fieldSets: readonly SourceFile[];
  validationRules: readonly SourceFile[];
  sharingReasons: readonly SourceFile[];
}

/** The files of one object's translation into one language: `<Object>-<lang>/` or `<Object>-<lang>.objectTranslation`. */
export interface TranslationSource {
  /** `<Object>-<lang>`. */
  name: string;
  files: readonly SourceFile[];
}

export interface SourceTree {
  /** The folder's path. */
  readonly root: string;
  /** False when there is no such folder; it then has no files. */
  readonly exists: boolean;
  /** The files of a kind, in path order. */
  files(kind: SourceKind): readonly SourceFile[];
  /** What every `objects` folder holds, per folder the `.object` files before the object folders. */
  objects(): readonly ObjectSource[];
  objectTranslations(): readonly TranslationSource[];
}

/** A walked folder; `entries` are file names and folders, in name order. */
interface Folder {
  name: string;
  path: string;
  entries: (string | Folder)[];
}

/** What an adapter gives the tree besides the walked folders. */
interface Disk {
  read(path: string): string;
  /** Where absent, the bytes are those of the text. */
  bytes?(path: string): Uint8Array;
  stamp(path: string): string | undefined;
}

/** The one skip rule: dependencies and hidden folders are not source. */
const skipped = (folder: string): boolean => folder === 'node_modules' || folder.startsWith('.');

const fileNames = (folder: Folder): string[] => folder.entries.filter((e): e is string => typeof e === 'string');
const subfolders = (folder: Folder): Folder[] => folder.entries.filter((e): e is Folder => typeof e !== 'string');

class File implements SourceFile {
  readonly path: string;
  readonly fileName: string;
  readonly name: string;
  private readonly disk: Disk;
  private readonly parent: Folder;

  constructor(disk: Disk, parent: Folder, fileName: string, suffix = '') {
    this.disk = disk;
    this.parent = parent;
    this.fileName = fileName;
    this.path = join(parent.path, fileName);
    this.name = fileName.slice(0, fileName.length - suffix.length);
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
  let all: { folder: Folder; fileName: string }[] | undefined;
  const everyFile = () => {
    if (all) return all;
    const out: { folder: Folder; fileName: string }[] = [];
    const visit = (folder: Folder) => {
      for (const e of folder.entries) {
        if (typeof e === 'string') out.push({ folder, fileName: e });
        else visit(e);
      }
    };
    const from = top();
    if (from) visit(from);
    return (all = out);
  };
  /** The folders of a name below the root, not looking inside one for another. */
  const foldersNamed = (name: string, folder = top(), out: Folder[] = []): Folder[] => {
    for (const sub of folder ? subfolders(folder) : []) {
      if (sub.name === name) out.push(sub);
      else foldersNamed(name, sub, out);
    }
    return out;
  };
  const byKind = new Map<SourceKind, SourceFile[]>();
  /** The files directly in `folder` that are of the kind a suffix names. */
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
        found = everyFile().flatMap(({ folder, fileName }) => {
          const place = places.find((p) => fileName.endsWith(p.suffix) && (p.folder === undefined || p.folder === folder.name));
          return place ? [new File(disk, folder, fileName, place.suffix)] : [];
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

/** Whether a path, a link followed, is a folder; a link to nothing is not. */
function isFolder(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/**
 * `real` holds the real paths of the folder and of those the walk came through. A link to a folder that holds one of them is a cycle and is
 * not entered; only a link is resolved, so that the walk costs no more without one.
 */
function walkDisk(name: string, path: string, real: readonly string[]): Folder {
  const entries: (string | Folder)[] = [];
  const own = real.at(-1)!;
  // `readdirSync` gives the names in order.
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

/** The source folder at `root`, walked on first use. The walk is kept: a new tree sees new files. */
export function diskTree(root: string): SourceTree {
  return treeOf(root, onDisk, () => (isFolder(root) ? walkDisk(basename(root), root, [realpathSync(root)]) : undefined));
}

/** One file of disk, outside a tree. */
export function diskFile(path: string): SourceFile {
  const folder = dirname(path);
  const entries = { includes: (fileName: string) => statSync(join(folder, fileName), { throwIfNoEntry: false }) !== undefined };
  return new File(onDisk, { name: basename(folder), path: folder, entries: entries as Folder['entries'] }, basename(path));
}

/** A source folder that is only in memory, for tests: file texts by path below the root. A path ending in `/` is an empty folder. */
export function memoryTree(files: Readonly<Record<string, string>>, root = '/memory'): SourceTree {
  const texts = new Map(Object.entries(files).map(([path, text]) => [join(root, path), text]));
  const read = (path: string): string => {
    const text = texts.get(path);
    if (text === undefined) throw new Error(`no such file: ${path}`);
    return text;
  };
  const walk = (): Folder => {
    const top: Folder = { name: basename(root), path: root, entries: [] };
    // By path segment, the order a walk of a disk lists them in.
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
