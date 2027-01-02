// What the upper and lower case escapes of a query mean, what is stored for a name with a control character, and what an Apex string makes of them (#346).
Savepoint sp = Database.setSavepoint();
List<String> names = new List<String>{ 'Sb a\tb', 'Sb aTb', 'Sb a\bb', 'Sb aBb', 'Sb a\fb', 'Sb aFb', 'Sb a b', 'Sb ab' };
List<Account> made = new List<Account>();
for (Integer i = 0; i < names.size(); i++) made.add(new Account(Name = names[i], Site = names[i], AccountNumber = String.valueOf(i + 1)));
for (Database.SaveResult r : Database.insert(made, false)) if (!r.isSuccess()) System.debug(r.getErrors()[0].getMessage());
String keys(List<SObject> rows) {
    List<Integer> found = new List<Integer>();
    for (SObject row : rows) found.add(Integer.valueOf(row.get('AccountNumber')));
    found.sort();
    return '{' + String.join(found, ',') + '}';
}
void ask(String condition) {
    try {
        System.debug('text ' + condition + ' ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE ' + condition + ' AND Name LIKE \'Sb%\'')));
    } catch (Exception e) {
        System.debug('text ' + condition + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}

System.debug('brackets Name LIKE \'Sb a\\tb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\tb' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\tb\'');
System.debug('brackets Name = \'Sb a\\tb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\tb' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\tb\'');
System.debug('brackets Name LIKE \'Sb a\\bb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\bb' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\bb\'');
System.debug('brackets Name = \'Sb a\\bb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\bb' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\bb\'');
System.debug('brackets Name LIKE \'Sb a\\fb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\fb' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\fb\'');
System.debug('brackets Name = \'Sb a\\fb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\fb' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\fb\'');
System.debug('brackets Name LIKE \'Sb a\\Tb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\Tb' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\Tb\'');
System.debug('brackets Name = \'Sb a\\Tb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\Tb' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\Tb\'');
System.debug('brackets Name LIKE \'Sb a\\Bb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\Bb' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\Bb\'');
System.debug('brackets Name = \'Sb a\\Bb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\Bb' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\Bb\'');
System.debug('brackets Name LIKE \'Sb a\\Fb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name LIKE 'Sb a\Fb' AND Name LIKE 'Sb%']));
ask('Name LIKE \'Sb a\\Fb\'');
System.debug('brackets Name = \'Sb a\\Fb\'' + ' ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb a\Fb' AND Name LIKE 'Sb%']));
ask('Name = \'Sb a\\Fb\'');
Database.rollback(sp);
System.debug('apex \\n is the control character, the letter' + ' ' + 'a\nb'.equals('a\nb') + ' ' + 'a\nb'.equals('anb'));
System.debug('apex \\r is the control character, the letter' + ' ' + 'a\rb'.equals('a\rb') + ' ' + 'a\rb'.equals('arb'));
System.debug('apex \\t is the control character, the letter' + ' ' + 'a\tb'.equals('a\tb') + ' ' + 'a\tb'.equals('atb'));
System.debug('apex \\b is the control character, the letter' + ' ' + 'a\bb'.equals('a\bb') + ' ' + 'a\bb'.equals('abb'));
System.debug('apex \\f is the control character, the letter' + ' ' + 'a\fb'.equals('a\fb') + ' ' + 'a\fb'.equals('afb'));
System.debug('apex \\N is the control character, the letter' + ' ' + 'a\Nb'.equals('a\nb') + ' ' + 'a\Nb'.equals('aNb'));
System.debug('apex \\R is the control character, the letter' + ' ' + 'a\Rb'.equals('a\rb') + ' ' + 'a\Rb'.equals('aRb'));
System.debug('apex \\T is the control character, the letter' + ' ' + 'a\Tb'.equals('a\tb') + ' ' + 'a\Tb'.equals('aTb'));
System.debug('apex \\B is the control character, the letter' + ' ' + 'a\Bb'.equals('a\bb') + ' ' + 'a\Bb'.equals('aBb'));
System.debug('apex \\F is the control character, the letter' + ' ' + 'a\Fb'.equals('a\fb') + ' ' + 'a\Fb'.equals('aFb'));
System.debug('apex \\u005Cb is \\\\b' + ' ' + 'a\u005Cb'.equals('a\\b') + ' ' + 'a\u005Cb'.length());
System.debug('apex \\u005C\\u005Cb is \\\\b' + ' ' + 'a\u005C\u005Cb'.equals('a\\b') + ' ' + 'a\u005C\u005Cb'.length());
System.debug('apex \\u005Cnb is \\\\nb' + ' ' + 'a\u005Cnb'.equals('a\\nb') + ' ' + 'a\u005Cnb'.length());
System.debug('apex \\u0027b is \\\'b' + ' ' + 'a\u0027b'.equals('a\'b') + ' ' + 'a\u0027b'.length());
