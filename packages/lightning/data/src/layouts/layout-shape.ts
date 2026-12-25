// A layout of source in the shape of the UI API's record layout: sections of rows of items.

import { childText, childrenNamed, type FieldSchema, type SObjectSchema, type XmlNode } from '@napex/schema';
import type { Json } from '../shapes.ts';
import { canSee, fieldOf, isTextName, labelOf, type Ui } from '../context.ts';
import { unrecorded } from '../unrecorded.ts';

const flag = (node: XmlNode, name: string): boolean => childText(node, name) === 'true';

const mustFill = (f: FieldSchema): boolean => !f.nillable && !f.defaultedOnCreate && f.type !== 'boolean' && !!(f.createable || f.updateable);

const itemLabel = (f: FieldSchema, label: string): string => (f.referenceTo?.length && !f.custom ? label.replace(/ ID$/, '') : label);

export interface LayoutRequest {
  recordTypeId: string;
  layoutType: string;
  mode: string;
}

const AUDIT: { [field: string]: string } = { CreatedById: 'CreatedDate', LastModifiedById: 'LastModifiedDate' };

const component = (ui: Ui, d: SObjectSchema, f: FieldSchema): Json => ({ apiName: f.name, componentType: 'Field', label: labelOf(ui, d, f) });

function item(ui: Ui, d: SObjectSchema, f: FieldSchema, behavior: string | undefined, uiBehavior: Json): Json {
  const stamp = fieldOf(d, AUDIT[f.name] ?? '');
  const editable = behavior !== 'Readonly' && f.name !== 'OwnerId';
  return {
    editableForNew: editable && ui.access.writable(d, f, 'create'),
    editableForUpdate: editable && ui.access.writable(d, f, 'update'),
    label: itemLabel(f, labelOf(ui, d, f)),
    layoutComponents: [f, ...(stamp ? [stamp] : [])].map((shown) => component(ui, d, shown)),
    lookupIdApiName: f.nameField ? 'Id' : f.referenceTo?.length ? f.name : null,
    required: behavior === 'Required' || (behavior !== 'Readonly' && (mustFill(f) || isTextName(d, f))),
    sortable: false,
    uiBehavior,
  };
}

const EMPTY_SPACE: Json = {
  editableForNew: false,
  editableForUpdate: false,
  label: '',
  layoutComponents: [{ apiName: null, componentType: 'EmptySpace' }],
  lookupIdApiName: null,
  required: false,
  sortable: false,
  uiBehavior: null,
};

const layoutOf = (d: SObjectSchema, at: LayoutRequest, sections: Json[]): { [key: string]: Json } => ({
  id: unrecorded(`the id of a layout of ${d.name}`),
  layoutType: at.layoutType,
  mode: at.mode,
  objectApiName: d.name,
  recordTypeId: at.recordTypeId,
  saveOptions: [],
  sections,
});

const nameFirst = <T extends { f: FieldSchema }>(column: T[]): T[] => [...column.filter((e) => e.f.nameField), ...column.filter((e) => !e.f.nameField)];

type Sections = { layoutRows: { layoutItems: { layoutComponents: { apiName: string | null }[] }[] }[] }[];

export const namesOnLayout = (layout: { [key: string]: Json }): string[] =>
  (layout.sections as Sections).flatMap((s) => s.layoutRows.flatMap((r) => r.layoutItems.flatMap((i) => i.layoutComponents.flatMap((c) => c.apiName ?? []))));

export function pageLayoutShape(ui: Ui, d: SObjectSchema, at: LayoutRequest): { [key: string]: Json } {
  const sections = childrenNamed(ui.layouts.pageLayout(ui, d, at.recordTypeId), 'layoutSections').flatMap((section): Json[] => {
    const columns = childrenNamed(section, 'layoutColumns').map((column) =>
      nameFirst(
        childrenNamed(column, 'layoutItems').flatMap((entry) => {
          const f = fieldOf(d, childText(entry, 'field') ?? '');
          const behavior = childText(entry, 'behavior');
          return f && canSee(ui, d, f) && !(at.mode === 'Create' && AUDIT[f.name]) ? [{ f, behavior }] : [];
        }),
      ).map(({ f, behavior }) => item(ui, d, f, behavior, behavior ?? null)),
    );
    const rows = Math.max(0, ...columns.map((c) => c.length));
    if (!rows) return [];
    const style = childText(section, 'style');
    return [
      {
        collapsible: false,
        columns: columns.length,
        heading: childText(section, 'label') ?? '',
        id: unrecorded(`the id of a layout section of ${d.name}`),
        layoutRows: Array.from({ length: rows }, (_, row) => ({ layoutItems: columns.map((c) => c[row] ?? EMPTY_SPACE) })),
        rows,
        tabOrder: style === 'TwoColumnsTopToBottom' ? 'TopDown' : unrecorded(`the tabOrder of a ${style} section`),
        useHeading: flag(section, at.mode === 'Create' ? 'editHeading' : 'detailHeading'),
      },
    ];
  });
  return layoutOf(d, at, sections);
}

export function compactLayoutShape(ui: Ui, d: SObjectSchema, at: LayoutRequest): { [key: string]: Json } {
  const items = ui.layouts
    .fieldsOf(ui, d, 'Compact', at.recordTypeId)
    .flatMap((path) => (path.length === 1 ? [fieldOf(d, path[0]!)!] : []))
    .filter((f) => canSee(ui, d, f))
    .map((f) => item(ui, d, f, 'Readonly', unrecorded('uiBehavior in a compact layout')));
  const section = {
    collapsible: false,
    columns: 1,
    heading: '',
    id: unrecorded(`the id of a layout section of ${d.name}`),
    layoutRows: items.map((i) => ({ layoutItems: [i] })),
    rows: items.length,
    tabOrder: unrecorded('the tabOrder of a compact layout'),
    useHeading: false,
  };
  return layoutOf(d, at, [section]);
}
