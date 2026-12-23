class Kern {
    String text = 'core';
    Integer size() { return 5; }
}
class Shell {
    Kern core = new Kern();
    Account row = new Account(Name = 'row');
}
Map<String, Shell> byName = new Map<String, Shell>();
Shell missing = byName.get('x');
System.debug(missing?.core.text);
System.debug(missing?.core.text == 'core');
System.debug(missing?.core.text.length());
System.debug(missing?.core.size());
System.debug(missing?.row.Name == 'row');
System.debug(byName.get('x')?.row.Name == 'row');
System.debug(missing?.core.text.toUpperCase().length() ?? -1);
byName.put('x', new Shell());
System.debug(byName.get('x')?.row.Name == 'row');
System.debug(byName.get('x')?.core.text.length());
