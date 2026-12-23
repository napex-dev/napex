// What String.escapeSingleQuotes escapes, and the text then as a value in dynamic SOQL.
for (String s : new List<String>{ 'a\'b', 'a\\b', 'a\\\'b', 'a"b', 'a\\ b', '\\', '' }) {
    System.debug('[' + s + '] [' + String.escapeSingleQuotes(s) + ']');
}
insert new Account(Name = 'Sb_esc a\\b\'c');
String n = String.escapeSingleQuotes('Sb_esc a\\b\'c');
System.debug(Database.countQuery('SELECT COUNT() FROM Account WHERE Name = \'' + n + '\''));
