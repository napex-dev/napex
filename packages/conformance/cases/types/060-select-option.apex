// SelectOption (a Visualforce picklist item): constructors, getters, setters, and how it prints (dlrs and NPSP build pickers).
SelectOption two = new SelectOption('v1', 'Label 1');
System.debug('two value ' + two.getValue());
System.debug('two label ' + two.getLabel());
System.debug('two disabled ' + two.getDisabled());
System.debug('two escape ' + two.getEscapeItem());
SelectOption three = new SelectOption('v2', 'Label <2>', true);
System.debug('three value ' + three.getValue());
System.debug('three label ' + three.getLabel());
System.debug('three disabled ' + three.getDisabled());
two.setValue('v9');
two.setLabel('Label 9');
two.setDisabled(true);
two.setEscapeItem(false);
System.debug('set value ' + two.getValue());
System.debug('set label ' + two.getLabel());
System.debug('set disabled ' + two.getDisabled());
System.debug('set escape ' + two.getEscapeItem());
System.debug('print ' + three);
List<SelectOption> opts = new List<SelectOption>();
for (Integer i = 0; i < 3; i++) {
    opts.add(new SelectOption(i + '', i + ''));
}
System.debug('opts ' + opts.size() + ' ' + opts[2].getValue());
try {
    SelectOption n = new SelectOption(null, null);
    System.debug('null args ' + n.getValue() + ' ' + n.getLabel());
} catch (Exception e) {
    System.debug('null args: ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    SelectOption n = new SelectOption('a', null);
    System.debug('null label ' + n.getValue() + ' ' + n.getLabel());
} catch (Exception e) {
    System.debug('null label: ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    SelectOption n = new SelectOption(null, 'a');
    System.debug('null value ' + n.getValue() + ' ' + n.getLabel());
} catch (Exception e) {
    System.debug('null value: ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    SelectOption n = new SelectOption('a', 'b');
    n.setValue(null);
    System.debug('set null value ' + n.getValue());
} catch (Exception e) {
    System.debug('set null value: ' + e.getTypeName() + ': ' + e.getMessage());
}
System.debug('empty ' + new SelectOption('', ''));
