// IN and NOT IN a null, empty and {null} List and Set on a lookup field, which rows may leave empty (#352).
String line;
Savepoint sp = Database.setSavepoint();
Account top = new Account(Name = 'Sb_top', Site = 'top');
insert top;
List<String> sites = new List<String>{ 'apple', 'banana', null, 'null' };
List<Account> made = new List<Account>();
for (Integer i = 0; i < sites.size(); i++) made.add(new Account(Name = 'Sb_in', Site = sites[i], AccountNumber = String.valueOf(i + 1), ParentId = i == 0 ? top.Id : null));
insert made;
String keys(List<SObject> rows) {
    String found = '';
    for (SObject row : rows) found += (String) row.get('AccountNumber');
    return '{' + found + '}';
}

String thrown(Exception e) {
    return e.getTypeName() + ': ' + e.getMessage();
}

String dynamic(String condition, Object v) {
    String q = 'SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ' + condition + ' ORDER BY AccountNumber';
    try {
        return ' withBinds ' + keys(Database.queryWithBinds(q, new Map<String, Object>{ 'v' => v }, AccessLevel.USER_MODE));
    } catch (Exception e) {
        return ' withBinds ' + thrown(e);
    }
}

List<Id> lookupListNull = null;
line = 'lookup null List in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId IN :lookupListNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId IN :lookupListNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('ParentId IN :v', lookupListNull));
line = 'lookup null List not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId NOT IN :lookupListNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId NOT IN :lookupListNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('ParentId NOT IN :v', lookupListNull));
Set<Id> lookupSetNull = null;
line = 'lookup null Set in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId IN :lookupSetNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId IN :lookupSetNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('ParentId IN :v', lookupSetNull));
line = 'lookup null Set not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId NOT IN :lookupSetNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId NOT IN :lookupSetNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('ParentId NOT IN :v', lookupSetNull));
List<Id> lookupListEmpty = new List<Id>();
line = 'lookup empty List in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId IN :lookupListEmpty ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId IN :lookupListEmpty ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('ParentId IN :v', lookupListEmpty));
line = 'lookup empty List not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId NOT IN :lookupListEmpty ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId NOT IN :lookupListEmpty ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('ParentId NOT IN :v', lookupListEmpty));
Set<Id> lookupSetEmpty = new Set<Id>();
line = 'lookup empty Set in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId IN :lookupSetEmpty ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId IN :lookupSetEmpty ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('ParentId IN :v', lookupSetEmpty));
line = 'lookup empty Set not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId NOT IN :lookupSetEmpty ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId NOT IN :lookupSetEmpty ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('ParentId NOT IN :v', lookupSetEmpty));
List<Id> lookupListOfNull = new List<Id>{ null };
line = 'lookup {null} List in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId IN :lookupListOfNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId IN :lookupListOfNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('ParentId IN :v', lookupListOfNull));
line = 'lookup {null} List not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId NOT IN :lookupListOfNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId NOT IN :lookupListOfNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('ParentId NOT IN :v', lookupListOfNull));
Set<Id> lookupSetOfNull = new Set<Id>{ null };
line = 'lookup {null} Set in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId IN :lookupSetOfNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId IN :lookupSetOfNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('ParentId IN :v', lookupSetOfNull));
line = 'lookup {null} Set not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId NOT IN :lookupSetOfNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId NOT IN :lookupSetOfNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('ParentId NOT IN :v', lookupSetOfNull));
Database.rollback(sp);
