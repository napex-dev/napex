// IN and NOT IN a null, empty and {null} List and Set, on a text and an Id field, in brackets, Database.query and Database.queryWithBinds (#352).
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

List<String> textListNull = null;
line = 'text null List in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :textListNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site IN :textListNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Site IN :v', textListNull));
line = 'text null List not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site NOT IN :textListNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :textListNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Site NOT IN :v', textListNull));
Set<String> textSetNull = null;
line = 'text null Set in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :textSetNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site IN :textSetNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Site IN :v', textSetNull));
line = 'text null Set not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site NOT IN :textSetNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :textSetNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Site NOT IN :v', textSetNull));
List<String> textListEmpty = new List<String>();
line = 'text empty List in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :textListEmpty ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site IN :textListEmpty ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Site IN :v', textListEmpty));
line = 'text empty List not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site NOT IN :textListEmpty ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :textListEmpty ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Site NOT IN :v', textListEmpty));
Set<String> textSetEmpty = new Set<String>();
line = 'text empty Set in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :textSetEmpty ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site IN :textSetEmpty ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Site IN :v', textSetEmpty));
line = 'text empty Set not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site NOT IN :textSetEmpty ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :textSetEmpty ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Site NOT IN :v', textSetEmpty));
List<String> textListOfNull = new List<String>{ null };
line = 'text {null} List in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :textListOfNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site IN :textListOfNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Site IN :v', textListOfNull));
line = 'text {null} List not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site NOT IN :textListOfNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :textListOfNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Site NOT IN :v', textListOfNull));
Set<String> textSetOfNull = new Set<String>{ null };
line = 'text {null} Set in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :textSetOfNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site IN :textSetOfNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Site IN :v', textSetOfNull));
line = 'text {null} Set not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site NOT IN :textSetOfNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :textSetOfNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Site NOT IN :v', textSetOfNull));
List<Id> idListNull = null;
line = 'id null List in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id IN :idListNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id IN :idListNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Id IN :v', idListNull));
line = 'id null List not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id NOT IN :idListNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id NOT IN :idListNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Id NOT IN :v', idListNull));
Set<Id> idSetNull = null;
line = 'id null Set in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id IN :idSetNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id IN :idSetNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Id IN :v', idSetNull));
line = 'id null Set not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id NOT IN :idSetNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id NOT IN :idSetNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Id NOT IN :v', idSetNull));
List<Id> idListEmpty = new List<Id>();
line = 'id empty List in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id IN :idListEmpty ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id IN :idListEmpty ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Id IN :v', idListEmpty));
line = 'id empty List not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id NOT IN :idListEmpty ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id NOT IN :idListEmpty ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Id NOT IN :v', idListEmpty));
Set<Id> idSetEmpty = new Set<Id>();
line = 'id empty Set in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id IN :idSetEmpty ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id IN :idSetEmpty ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Id IN :v', idSetEmpty));
line = 'id empty Set not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id NOT IN :idSetEmpty ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id NOT IN :idSetEmpty ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Id NOT IN :v', idSetEmpty));
List<Id> idListOfNull = new List<Id>{ null };
line = 'id {null} List in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id IN :idListOfNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id IN :idListOfNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Id IN :v', idListOfNull));
line = 'id {null} List not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id NOT IN :idListOfNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id NOT IN :idListOfNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Id NOT IN :v', idListOfNull));
Set<Id> idSetOfNull = new Set<Id>{ null };
line = 'id {null} Set in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id IN :idSetOfNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id IN :idSetOfNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Id IN :v', idSetOfNull));
line = 'id {null} Set not in';
try { line += ' brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id NOT IN :idSetOfNull ORDER BY AccountNumber]); } catch (Exception e) { line += ' brackets ' + thrown(e); }
try { line += ' query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id NOT IN :idSetOfNull ORDER BY AccountNumber')); } catch (Exception e) { line += ' query ' + thrown(e); }
System.debug(line + dynamic('Id NOT IN :v', idSetOfNull));
Database.rollback(sp);
