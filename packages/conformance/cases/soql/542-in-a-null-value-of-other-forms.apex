// IN a null single value, a null from a method or a field, a written null, and = and != a null List (#352).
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

String text = null;
Id one = null;
List<String> n = null;
Set<String> ss = null;
List<Id> ids = null;
List<String> none() {
    return null;
}
try { System.debug('method in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :none() ORDER BY AccountNumber])); } catch (Exception e) { System.debug('method in brackets ' + thrown(e)); }
try { System.debug('method not in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site NOT IN :none() ORDER BY AccountNumber])); } catch (Exception e) { System.debug('method not in brackets ' + thrown(e)); }
try { System.debug('null List = brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site = :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('null List = brackets ' + thrown(e)); }
try { System.debug('null List = query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site = :n ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('null List = query ' + thrown(e)); }
try { System.debug('null List != brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site != :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('null List != brackets ' + thrown(e)); }
try { System.debug('null List != query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site != :n ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('null List != query ' + thrown(e)); }
try { System.debug('null Set = brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site = :ss ORDER BY AccountNumber])); } catch (Exception e) { System.debug('null Set = brackets ' + thrown(e)); }
try { System.debug('null Set = query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site = :ss ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('null Set = query ' + thrown(e)); }
try { System.debug('null Set != brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site != :ss ORDER BY AccountNumber])); } catch (Exception e) { System.debug('null Set != brackets ' + thrown(e)); }
try { System.debug('null Set != query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site != :ss ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('null Set != query ' + thrown(e)); }
try { System.debug('null Ids = brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId = :ids ORDER BY AccountNumber])); } catch (Exception e) { System.debug('null Ids = brackets ' + thrown(e)); }
try { System.debug('null Ids = query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId = :ids ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('null Ids = query ' + thrown(e)); }
try { System.debug('null Ids != brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND ParentId != :ids ORDER BY AccountNumber])); } catch (Exception e) { System.debug('null Ids != brackets ' + thrown(e)); }
try { System.debug('null Ids != query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId != :ids ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('null Ids != query ' + thrown(e)); }
try { System.debug('null String in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site IN :text ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('null String in query ' + thrown(e)); }
try { System.debug('null String not in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :text ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('null String not in query ' + thrown(e)); }
try { System.debug('null Id in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId IN :one ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('null Id in query ' + thrown(e)); }
try { System.debug('null Id not in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ParentId NOT IN :one ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('null Id not in query ' + thrown(e)); }
void dynamic(String label, String condition, Object v) {
    try {
        System.debug(label + ' ' + keys(Database.queryWithBinds('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ' + condition + ' ORDER BY AccountNumber', new Map<String, Object>{ 'v' => v }, AccessLevel.USER_MODE)));
    } catch (Exception e) {
        System.debug(label + ' ' + thrown(e));
    }
}

dynamic('withBinds null String in', 'Site IN :v', text);
dynamic('withBinds null String not in', 'Site NOT IN :v', text);
dynamic('withBinds null =', 'Site = :v', n);
dynamic('withBinds null !=', 'Site != :v', n);
for (String written : new List<String>{ 'Site IN null', 'Site NOT IN null', 'Site IN :null', 'Site IN (null)', 'Site NOT IN (null)' }) dynamic('written ' + written, written, null);
Database.rollback(sp);
