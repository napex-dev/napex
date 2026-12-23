// VisualEditor: DynamicPickList (a class to extend), DataRow and DynamicPickListRows (case visualeditor/001).

import { NotImplementedError, boolean, definePlugin, integer, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';

const DATA_ROW = 'VisualEditor.DataRow';

type Row = { label: Value; value: Value; selected: boolean };
type RowsState = { rows: Value[] };

const rowOf = (v: Value): Row => (v as { t: 'Ref'; v: ApexObject }).v.native as Row;
const rowsOf = (self: Value): RowsState => (self as { t: 'Ref'; v: ApexObject }).v.native as RowsState;

export const visualEditorPlugin = definePlugin({
  name: 'stdlib/visualeditor',
  register(r) {
    r.defineClass('DataRow', {
      namespace: 'VisualEditor',
      constructors: [
        { params: ['String', 'Object'], impl: (_, self, [label, value]) => void (self.native = { label: label ?? null, value: value ?? null, selected: false } satisfies Row) },
        { params: ['String', 'Object', 'Boolean'], impl: (_, self, [label, value, selected]) => void (self.native = { label: label ?? null, value: value ?? null, selected: selected?.t === 'Boolean' && selected.v } satisfies Row) },
      ],
      instance: {
        getLabel: { params: [], returns: 'String', impl: (_, self) => rowOf(self).label },
        getValue: { params: [], returns: 'Object', impl: (_, self) => rowOf(self).value },
        isSelected: { params: [], returns: 'Boolean', impl: (_, self) => boolean(rowOf(self).selected) },
      },
    });

    r.defineClass('DynamicPickListRows', {
      namespace: 'VisualEditor',
      constructors: [{ params: [], impl: (_, self) => void (self.native = { rows: [] } satisfies RowsState) }],
      instance: {
        addRow: { params: [DATA_ROW], returns: 'void', impl: (_, self, [row]) => void rowsOf(self).rows.push(row ?? null) },
        getDataRows: { params: [], returns: `List<${DATA_ROW}>`, impl: (ctx, self) => rowList(ctx, rowsOf(self).rows) },
        get: { params: ['Integer'], returns: DATA_ROW, impl: (ctx, self, [i]) => {
            const rows = rowsOf(self).rows;
            if (i?.t !== 'Integer' || i.v < 0 || i.v >= rows.length) throw new NotImplementedError('DynamicPickListRows.get with an index out of range', ctx.loc);
            return rows[i.v]!;
          } },
        size: { params: [], returns: 'Integer', impl: (_, self) => integer(rowsOf(self).rows.length) },
      },
    });

    // The base class gives a label for a value by looking it up in the rows `getValues()` returns (null for none).
    r.defineClass('DynamicPickList', {
      namespace: 'VisualEditor',
      extensible: true,
      constructors: [{ params: [], impl: () => undefined }],
      instance: {
        getLabel: { params: ['Object'], returns: 'String', impl: (ctx, self, [value]) => {
            const rows = rowsOf(ctx.call(self, 'getValues', []));
            for (const row of rows.rows) if (row && ctx.equals(rowOf(row).value, value ?? null)) return rowOf(row).label;
            return null;
          } },
      },
    });
  },
});

function rowList(ctx: NativeContext, rows: Value[]): Value {
  const list = ctx.construct({ name: 'List', args: [{ name: DATA_ROW, args: [] }] }, []);
  for (const row of rows) ctx.call(list, 'add', [row]);
  return list;
}
