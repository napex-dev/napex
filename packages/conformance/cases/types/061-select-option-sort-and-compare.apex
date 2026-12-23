// Sorting a list of SelectOption (dlrs sorts its parent-object picklist): the order, and what compareTo says.
List<SelectOption> opts = new List<SelectOption>{
    new SelectOption('c', 'Charlie'),
    new SelectOption('a', 'alpha'),
    new SelectOption('b', 'Bravo'),
    new SelectOption('', 'Select Parent Object'),
    new SelectOption('z', 'Alpha'),
    new SelectOption('y', 'Alpha')
};
opts.sort();
for (SelectOption o : opts) System.debug('sorted ' + o.getLabel() + ' / ' + o.getValue());

List<SelectOption> byValue = new List<SelectOption>{ new SelectOption('b', 'Same'), new SelectOption('a', 'Same') };
byValue.sort();
System.debug('same label ' + byValue[0].getValue() + byValue[1].getValue());

List<SelectOption> disabled = new List<SelectOption>{ new SelectOption('1', 'B', true), new SelectOption('2', 'A', false) };
disabled.sort();
System.debug('with disabled ' + disabled[0].getLabel() + disabled[1].getLabel());

List<SelectOption> one = new List<SelectOption>{ new SelectOption('1', 'only') };
one.sort();
System.debug('one ' + one.size());
List<SelectOption> empty = new List<SelectOption>();
empty.sort();
System.debug('empty ' + empty.size());

List<SelectOption> accents = new List<SelectOption>{ new SelectOption('1', 'Zed'), new SelectOption('2', 'Ålesund'), new SelectOption('3', 'apple'), new SelectOption('4', '10 things'), new SelectOption('5', '_under') };
accents.sort();
for (SelectOption o : accents) System.debug('accents ' + o.getLabel());
