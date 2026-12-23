public class Ve_Picklist extends VisualEditor.DynamicPickList {
    public override VisualEditor.DataRow getDefaultValue() {
        return new VisualEditor.DataRow('Second', 'two');
    }

    public override VisualEditor.DynamicPickListRows getValues() {
        VisualEditor.DynamicPickListRows rows = new VisualEditor.DynamicPickListRows();
        rows.addRow(new VisualEditor.DataRow('First', 'one'));
        rows.addRow(new VisualEditor.DataRow('Second', 'two'));
        return rows;
    }
}
