// A class that extends VisualEditor.DynamicPickList, its rows and data rows.
Ve_Picklist p = new Ve_Picklist();
VisualEditor.DataRow d = p.getDefaultValue();
System.debug(d.getLabel());
System.debug(d.getValue());
System.debug(d.isSelected());
VisualEditor.DynamicPickListRows rows = p.getValues();
System.debug(rows.size());
List<VisualEditor.DataRow> dataRows = rows.getDataRows();
System.debug(dataRows.size());
for (VisualEditor.DataRow r : dataRows) {
  System.debug(r.getLabel() + '=' + r.getValue() + ' ' + r.isSelected());
}
System.debug(rows.get(1).getLabel());
VisualEditor.DataRow sel = new VisualEditor.DataRow('Third', 'three', true);
System.debug(sel.isSelected());
System.debug(p.getLabel('one'));
System.debug(p.getLabel('two'));
System.debug(p.getLabel('nope'));
