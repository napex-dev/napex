// A Retriever for tests: serves the files of a source folder as if it were the org, so `--fetch-missing` runs without one.

import { filesUnder, type Retriever } from '../src/fetch.ts';
import type { MissingItem } from '../src/check.ts';

export function folderRetriever(folder: string): Retriever {
  return {
    async retrieve(items) {
      const wanted = items.flatMap((m) => filePatterns(m));
      return filesUnder(folder).filter((f) => wanted.some((re) => re.test(`/${f.path}`)));
    },
  };
}

function filePatterns(m: MissingItem): RegExp[] {
  const [obj, field] = m.name.split('=')[0]!.split('.');
  switch (m.kind) {
    case 'object':
      return [new RegExp(`/objects/${obj}/${obj}\\.object-meta\\.xml$`)];
    case 'field':
    case 'picklistValue':
      // The Metadata API returns the object file along with a field.
      return [new RegExp(`/objects/${obj}/fields/${field}\\.field-meta\\.xml$`), new RegExp(`/objects/${obj}/${obj}\\.object-meta\\.xml$`)];
    case 'class':
      return [new RegExp(`/classes/${m.name}\\.cls(-meta\\.xml)?$`)];
    case 'label':
      return [/\/labels\/CustomLabels\.labels-meta\.xml$/];
    case 'customPermission':
      return [new RegExp(`/customPermissions/${m.name}\\.customPermission-meta\\.xml$`)];
    case 'flow':
      return [new RegExp(`/flows/${m.name}\\.flow-meta\\.xml$`)];
    case 'recordType':
      return [new RegExp(`/objects/${obj}/recordTypes/${field}\\.recordType-meta\\.xml$`)];
    case 'profile':
      return [new RegExp(`/profiles/${encodeURIComponent(m.name).replaceAll('%20', '(%20| )')}\\.profile-meta\\.xml$`)];
    case 'permissionSet':
      return [new RegExp(`/permissionsets/${m.name}\\.permissionset-meta\\.xml$`)];
    case 'globalValueSet':
      return [new RegExp(`/globalValueSets/${m.name}\\.globalValueSet-meta\\.xml$`)];
  }
}
