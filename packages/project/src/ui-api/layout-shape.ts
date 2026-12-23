// A layout of source in the shape of the UI API's record layout: sections of rows of items.

import { childText, childrenNamed, type FieldSchema, type SObjectSchema, type XmlNode } from '@napex/mirror';
import type { Json } from '../live-org.ts';
import { canSee, canSet, fieldOf, isTextName, labelOf, type Ui } from './context.ts';

const flag = (node: XmlNode, name: string): boolean => childText(node, name) === 'true';

/** A field the form must have a value for: one the user's save would miss. */
const mustFill = (f: FieldSchema): boolean => !f.nillable && !f.defaultedOnCreate && f.type !== 'boolean' && !!(f.createable || f.updateable);

/** A standard lookup is named on a layout without its `ID`: `Parent Account`. */
const itemLabel = (f: FieldSchema, label: string): string => (f.referenceTo?.length && !f.custom ? label.replace(/ ID$/, '') : label);

export interface LayoutRequest {
  recordTypeId: string;
  layoutType: string;
  mode: string;
}

function item(ui: Ui, d: SObjectSchema, f: FieldSchema, behavior: string | undefined): Json {
  const label = labelOf(ui, d, f);
  return {
    editableForNew: behavior !== 'Readonly' && !!f.createable && canSet(ui, d, f),
    editableForUpdate: behavior !== 'Readonly' && !!f.updateable && canSet(ui, d, f),
    label: itemLabel(f, label),
    layoutComponents: [{ apiName: f.name, componentType: 'Field', label }],
    lookupIdApiName: f.nameField ? 'Id' : f.referenceTo?.length ? f.name : null,
    required: behavior === 'Required' || (behavior !== 'Readonly' && (mustFill(f) || isTextName(d, f))),
    sortable: false,
  };
}

const layoutOf = (d: SObjectSchema, at: LayoutRequest, sections: Json[]): { [key: string]: Json } => ({ layoutType: at.layoutType, mode: at.mode, objectApiName: d.name, recordTypeId: at.recordTypeId, sections });

/** The record layout of the source's page layout. Section and layout Ids are the org's, and left out. */
export function pageLayoutShape(ui: Ui, d: SObjectSchema, at: LayoutRequest): { [key: string]: Json } {
  const sections = childrenNamed(ui.layouts.pageLayout(ui, d, at.recordTypeId), 'layoutSections').map((section): Json => {
    const columns = childrenNamed(section, 'layoutColumns').map((column) =>
      childrenNamed(column, 'layoutItems').flatMap((entry) => {
        const f = fieldOf(d, childText(entry, 'field') ?? '');
        return f && canSee(ui, d, f) ? [item(ui, d, f, childText(entry, 'behavior'))] : [];
      }),
    );
    const rows = Math.max(0, ...columns.map((c) => c.length));
    return {
      // Source does not say whether a section collapses.
      collapsible: false,
      columns: columns.length,
      heading: childText(section, 'label') ?? '',
      layoutRows: Array.from({ length: rows }, (_, row) => ({ layoutItems: columns.flatMap((c) => c[row] ?? []) })),
      rows,
      useHeading: flag(section, 'editHeading'),
    };
  });
  return layoutOf(d, at, sections);
}

/** A compact layout as a record layout: one section, a field to a row. */
export function compactLayoutShape(ui: Ui, d: SObjectSchema, at: LayoutRequest): { [key: string]: Json } {
  const items = ui.layouts
    .fieldsOf(ui, d, 'Compact', at.recordTypeId)
    .flatMap((path) => (path.length === 1 ? [fieldOf(d, path[0]!)!] : []))
    .filter((f) => canSee(ui, d, f))
    .map((f) => item(ui, d, f, 'Readonly'));
  return layoutOf(d, at, [{ collapsible: false, columns: 1, heading: '', layoutRows: items.map((i) => ({ layoutItems: [i] })), rows: items.length, useHeading: false }]);
}
