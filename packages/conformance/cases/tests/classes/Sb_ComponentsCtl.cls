public class Sb_ComponentsCtl {
    public List<String> built() {
        List<String> out = new List<String>();
        Component.Apex.OutputPanel panel = new Component.Apex.OutputPanel(styleClass = 'box', layout = 'block');
        out.add(panel.styleClass + ' ' + panel.layout + ' ' + panel.id + ' ' + panel.rendered);
        out.add('children ' + panel.childComponents.size());
        Component.Apex.OutputText text = new Component.Apex.OutputText(value = '<b>', escape = false);
        panel.childComponents.add(text);
        panel.childComponents.add(new Component.Apex.OutputText());
        out.add('children ' + panel.childComponents.size() + ' ' + text.value + ' ' + text.escape + ' ' + new Component.Apex.OutputText().escape);
        Component.Apex.OutputLabel label = new Component.Apex.OutputLabel(value = 'Name', styleClass = 'l', escape = false);
        label.for = 'field1';
        out.add('label ' + label.for);
        Component.Apex.CommandButton button = new Component.Apex.CommandButton(styleClass = 's', rerender = 'tree', immediate = false, id = 'btn');
        out.add('unset ' + button.expressions.action);
        button.expressions.action = '{!save}';
        button.expressions.value = '{!$Label.Sb}';
        out.add(button.expressions.action + ' ' + button.expressions.value);
        out.add(button.id + ' ' + button.immediate + ' ' + button.reRender);
        Component.Apex.SelectList selectList = new Component.Apex.SelectList(id = 'x1', value = 'a', styleClass = 'c', style = 'height: 1px;', size = 1, multiselect = false);
        Component.Apex.SelectOptions options = new Component.Apex.SelectOptions();
        options.expressions.value = '{!opts}';
        selectList.childComponents.add(options);
        out.add('select ' + selectList.value + ' ' + selectList.size + ' ' + selectList.multiselect);
        Component.Apex.InputTextarea area = new Component.Apex.InputTextarea(styleClass = 'ta', rows = 3);
        out.add('area ' + area.rows);
        Component.c.Sb_Field field = new Component.c.Sb_Field(field = 'Name', appearRequired = true);
        field.expressions.record = '{!account}';
        out.add('custom ' + field.field + ' ' + field.appearRequired + ' ' + field.label);
        panel.childComponents.add(field);
        ApexPages.Component first = panel.childComponents[0];
        out.add('typed ' + (first instanceof Component.Apex.OutputText) + ' ' + first.childComponents.size());
        return out;
    }

    public static Component.Apex.OutputPanel panel() {
        return new Component.Apex.OutputPanel();
    }
}
