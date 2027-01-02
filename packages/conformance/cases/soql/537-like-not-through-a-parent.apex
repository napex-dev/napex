// NOT LIKE a null field through a relationship, to a parent that is there or not, for one pattern and for a list (#360).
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

String inWhere(String condition, Object v) {
    return keys(Database.queryWithBinds('SELECT AccountNumber FROM Account WHERE Name = \'Sb_list\' AND ' + condition + ' ORDER BY AccountNumber', new Map<String, Object>{ 'v' => v }, AccessLevel.USER_MODE));
}

for (Object v : new List<Object>{ 'a%', new List<String>{ 'a%' }, null, new List<String>{ null }, new List<String>() }) {
    System.debug(JSON.serialize(v) + ' parent ' + inWhere('Parent.Site LIKE :v', v) + ' not ' + inWhere('(NOT Parent.Site LIKE :v)', v));
}
System.debug('parent != ' + inWhere('Parent.Site != \'top\'', null));
Database.rollback(sp);
