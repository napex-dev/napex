// NOT LIKE a null field in HAVING, for one pattern and for a list (#360).
Savepoint sp = Database.setSavepoint();
Account filled = new Account(Name = 'Sb_top', Site = 'top');
Account bare = new Account(Name = 'Sb_top');
insert new List<Account>{ filled, bare };
List<String> sites = new List<String>{ 'apple', 'banana', null };
List<Id> parents = new List<Id>{ filled.Id, bare.Id, null };
List<Account> made = new List<Account>();
for (Integer i = 0; i < 3; i++) made.add(new Account(Name = 'Sb_list', Site = sites[i], AccountNumber = String.valueOf(i + 1), ParentId = parents[i]));
insert made;
String keys(List<SObject> rows) {
    String found = '';
    for (SObject row : rows) found += (String) row.get('AccountNumber');
    return '{' + found + '}';
}

String inHaving(String condition, Object v) {
    String found = '';
    for (SObject r : Database.queryWithBinds('SELECT Site s, COUNT(Id) c FROM Account WHERE Name = \'Sb_list\' GROUP BY Site HAVING ' + condition + ' ORDER BY Site', new Map<String, Object>{ 'v' => v }, AccessLevel.USER_MODE)) found += r.get('s') + ';';
    return found;
}

for (Object v : new List<Object>{ 'a%', new List<String>{ 'a%' }, null, new List<String>{ null }, new List<String>() }) {
    System.debug(JSON.serialize(v) + ' having ' + inHaving('Site LIKE :v', v) + ' not ' + inHaving('(NOT Site LIKE :v)', v) + ' not not ' + inHaving('(NOT (NOT Site LIKE :v))', v));
}
System.debug('having != ' + inHaving('Site != \'apple\'', null));
Database.rollback(sp);
