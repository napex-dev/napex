// The page and compact layout a user's record shows, from source; what source does not say is a Gap.
import { childText, childrenNamed, layerFiles, layerProfiles, profileNameOf, type SObjectSchema, type SourceFile, type SourceFolder, type SourceKind, type XmlNode } from '@napex/schema';
import { gap, type Layouts, type Ui } from '../context.ts';

export interface UiSource {
  readonly sources: SourceFolder[];
  readonly apiVersion: string;
}

export function projectLayouts(project: UiSource): Layouts {
  let files: Map<string, SourceFile> | undefined;
  const held = () =>
    (files ??= new Map(layerFiles(project.sources, ['layout', 'compactLayout', 'recordType', 'object', 'tab']).map(({ file, kind }) => [`${kind}/${decodeURIComponent(file.name).toLowerCase()}`, file])));
  const fileNamed = (kind: SourceKind, name: string): SourceFile | undefined => held().get(`${kind}/${name.toLowerCase()}`);

  const profile = (ui: Ui) => {
    const name = ui.access.profile()?.name.toLowerCase();
    return name === undefined ? undefined : layerProfiles(project.sources, ['profile', 'retrievedProfile']).find((p) => profileNameOf(p.name).toLowerCase() === name);
  };

  const recordTypeName = (d: SObjectSchema, id: string | undefined): string | undefined => d.recordTypes?.find((r) => !r.master && r.id === id)?.developerName;

  const pageLayout: Layouts['pageLayout'] = (ui, d, recordTypeId) => {
    const type = recordTypeName(d, recordTypeId);
    const assigned = profile(ui)
      ?.entries('layoutAssignments', 'layout')
      .filter((a) => a.layout!.toLowerCase().startsWith(`${d.name.toLowerCase()}-`));
    const named = assigned?.find((a) => (a.recordType?.split('.')[1] ?? '').toLowerCase() === (type ?? '').toLowerCase()) ?? assigned?.find((a) => !a.recordType);
    let file = named && fileNamed('layout', decodeURIComponent(named.layout!));
    if (!named) {
      const own = [...held()].filter(([key]) => key.startsWith(`layout/${d.name.toLowerCase()}-`));
      if (own.length === 1) {
        ui.warn(`the source assigns no page layout of ${d.name} to the user's profile: the only one there is, is used`);
        file = own[0]![1];
      }
    }
    if (!file) gap(ui, `the page layout of ${d.name}${type ? ` (${type})` : ''}: the source holds no layout assigned to the user's profile, nor a single one`);
    return file!.xml();
  };

  const compactLayout = (ui: Ui, d: SObjectSchema, recordTypeId: string | undefined): XmlNode => {
    const assignedIn = (file: SourceFile | undefined) => file && childText(file.xml(), 'compactLayoutAssignment');
    const type = recordTypeName(d, recordTypeId);
    const name = (type ? assignedIn(fileNamed('recordType', `${d.name}.${type}`)) : undefined) ?? assignedIn(fileNamed('object', d.name));
    const file = name && name !== 'SYSTEM' ? fileNamed('compactLayout', `${d.name}.${name}`) : undefined;
    if (!file) gap(ui, `the compact layout of ${d.name}: the source holds none assigned to the object`);
    return file!.xml();
  };

  return {
    apiVersion: project.apiVersion,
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
        const parent = field.relationshipName && field.referenceTo?.some((t) => ui.ctx.sobject(t)?.fields.some((f) => f.name === 'Name'));
        return parent ? [[field.name], [field.relationshipName!, 'Name']] : [[field.name]];
      });
    },
    pageLayout,
    tabMotif(object) {
      const tab = fileNamed('tab', object);
      return tab && childText(tab.xml(), 'motif');
    },
  };
}
