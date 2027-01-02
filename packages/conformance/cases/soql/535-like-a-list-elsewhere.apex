// LIKE a list under the other forms of NOT, in subqueries, with binds from a map and of other types (#360).
Savepoint sp = Database.setSavepoint();
List<String> sites = new List<String>{ 'apple', 'banana', 'Cherry pie', null };
List<Account> made = new List<Account>();
for (Integer i = 0; i < sites.size(); i++) made.add(new Account(Name = 'Sb_list', Site = sites[i], AccountNumber = String.valueOf(i + 1)));
insert made;
List<Contact> people = new List<Contact>();
for (Integer i = 0; i < 3; i++) people.add(new Contact(LastName = new List<String>{ 'apple', 'banana', 'Cherry pie' }[i], AccountId = made[i].Id));
insert people;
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
show('map list', 'Site LIKE :v', ps);
show('map set', 'Site LIKE :v', new Set<String>(ps));
show('map list not', '(NOT Site LIKE :v)', ps);
show('map empty', 'Site LIKE :v', new List<String>());
show('map null', 'Site LIKE :v', null);
show('map {null}', 'Site LIKE :v', new List<String>{ null });
show('single null string', 'Site LIKE :v', (String) null);
show('single null string not', '(NOT Site LIKE :v)', (String) null);
show('single empty string', 'Site LIKE :v', '');
show('single null string equals', 'Site = :v', (String) null);
show('single empty string not', '(NOT Site LIKE :v)', '');
show('NOT NOT', '(NOT (NOT Site LIKE :v))', ps);
show('NOT of OR', '(NOT (Site LIKE :v OR Site = \'Cherry pie\'))', ps);
show('NOT of AND', '(NOT (Site LIKE :v AND Site LIKE \'%e\'))', ps);
show('semi-join', 'Id IN (SELECT AccountId FROM Contact WHERE LastName LIKE :v)', ps);
show('anti-join', 'Id NOT IN (SELECT AccountId FROM Contact WHERE LastName LIKE :v)', ps);
show('toLabel', 'toLabel(Industry) LIKE :v', ps);
show('List<Object>', 'Site LIKE :v', new List<Object>{ 'a%', 'b%' });
show('List<Object> mixed', 'Site LIKE :v', new List<Object>{ 'a%', 1 });
show('List<Integer>', 'Site LIKE :v', new List<Integer>{ 1 });
show('List<Integer> empty', 'Site LIKE :v', new List<Integer>());
show('Integer', 'Site LIKE :v', 1);
show('List<Id>', 'Site LIKE :v', new List<Id>{ made[0].Id });
show('List<Account>', 'Site LIKE :v', new List<Account>{ made[0] });
show('Id field', 'Id LIKE :v', new List<String>{ made[0].Id });
show('number field', 'NumberOfEmployees LIKE :v', ps);
show('number field empty', 'NumberOfEmployees LIKE :v', new List<String>());

try {
    List<Account> found = [SELECT AccountNumber, (SELECT LastName FROM Contacts WHERE LastName LIKE :ps) FROM Account WHERE Name = 'Sb_list' ORDER BY AccountNumber];
    String sizes = '';
    for (Account a : found) sizes += a.Contacts.size();
    System.debug('child subquery ' + sizes);
} catch (Exception e) {
    System.debug('child subquery ' + thrown(e));
}
try {
    System.debug('count in brackets ' + [SELECT COUNT() FROM Account WHERE Name = 'Sb_list' AND Site LIKE :ps]);
    System.debug('countQuery ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name = \'Sb_list\' AND Site LIKE :ps'));
} catch (Exception e) {
    System.debug('aggregates ' + thrown(e));
}
String none = null;
String empty = '';
System.debug('static single null ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_list' AND Site LIKE :none ORDER BY AccountNumber]) + ' not ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_list' AND (NOT Site LIKE :none) ORDER BY AccountNumber]));
System.debug('static single empty ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_list' AND Site LIKE :empty ORDER BY AccountNumber]) + ' not ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_list' AND (NOT Site LIKE :empty) ORDER BY AccountNumber]));
Database.rollback(sp);
