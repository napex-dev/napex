// The forms of LIKE written out in query text that the org takes or refuses: a value list, null, empty text and NOT before LIKE (#360).
Savepoint sp = Database.setSavepoint();
List<String> sites = new List<String>{ 'apple', 'banana', 'Cherry pie', null };
List<Account> made = new List<Account>();
for (Integer i = 0; i < sites.size(); i++) made.add(new Account(Name = 'Sb_list', Site = sites[i], AccountNumber = String.valueOf(i + 1)));
insert made;
String keys(List<SObject> rows) {
    String found = '';
    for (SObject row : rows) found += (String) row.get('AccountNumber');
    return '{' + found + '}';
}

String thrown(Exception e) {
    return e.getTypeName() + ': ' + e.getMessage();
}

void show(String label, String condition, Object v) {
    try {
        System.debug(label + ' ' + keys(Database.queryWithBinds('SELECT AccountNumber FROM Account WHERE Name = \'Sb_list\' AND ' + condition + ' ORDER BY AccountNumber', new Map<String, Object>{ 'v' => v }, AccessLevel.USER_MODE)));
    } catch (Exception e) {
        System.debug(label + ' ' + thrown(e));
    }
}

List<String> ps = new List<String>{ 'a%', 'b%' };
show('literal empty', 'Site LIKE \'\'', null);
show('literal empty not', '(NOT Site LIKE \'\')', null);
show('written list with null', 'Site LIKE (null, \'b%\')', null);
show('written list with null not', '(NOT Site LIKE (null, \'b%\'))', null);
show('literal null', 'Site LIKE null', null);
show('literal null not', '(NOT Site LIKE null)', null);
show('field NOT LIKE', 'Site NOT LIKE :v', ps);
show('NOT without brackets', 'NOT Site LIKE :v', ps);
show('written list', 'Site LIKE (\'a%\', \'b%\')', null);
show('written list not', '(NOT Site LIKE (\'a%\', \'b%\'))', null);
show('written one', 'Site LIKE (\'a%\')', null);
show('written with bind', 'Site LIKE (:v, \'b%\')', 'a%');
Database.rollback(sp);
