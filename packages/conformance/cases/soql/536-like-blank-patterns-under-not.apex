// A blank or null pattern of LIKE under NOT, beside other conditions, through a missing parent, and a list of Ids (#360).
Savepoint sp = Database.setSavepoint();
Account top = new Account(Name = 'Sb_top', Site = 'top');
insert top;
List<String> sites = new List<String>{ 'apple', 'banana', String.valueOf(top.Id), null };
List<Account> made = new List<Account>();
for (Integer i = 0; i < sites.size(); i++) made.add(new Account(Name = 'Sb_list', Site = sites[i], AccountNumber = String.valueOf(i + 1), ParentId = i == 0 ? top.Id : null));
insert made;
String keys(List<SObject> rows) {
    String found = '';
    for (SObject row : rows) found += (String) row.get('AccountNumber');
    return '{' + found + '}';
}

void show(String label, String condition, Object v) {
    try {
        System.debug(label + ' ' + keys(Database.queryWithBinds('SELECT AccountNumber FROM Account WHERE Name = \'Sb_list\' AND ' + condition + ' ORDER BY AccountNumber', new Map<String, Object>{ 'v' => v }, AccessLevel.USER_MODE)));
    } catch (Exception e) {
        System.debug(label + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}

for (Object v : new List<Object>{ null, '', new List<String>{ null }, new List<String>{ null, 'b%' }, new List<String>(), ' ', new List<String>{ ' ' } }) {
    String of_v = JSON.serialize(v);
    show(of_v + ' like', 'Site LIKE :v', v);
    show(of_v + ' not', '(NOT Site LIKE :v)', v);
    show(of_v + ' not not', '(NOT (NOT Site LIKE :v))', v);
    show(of_v + ' not or', '(NOT (Site LIKE :v OR Site = \'apple\'))', v);
    show(of_v + ' not and', '(NOT (Site LIKE :v AND Name = \'Sb_list\'))', v);
    show(of_v + ' parent', 'Parent.Site LIKE :v', v);
    show(of_v + ' parent not', '(NOT Parent.Site LIKE :v)', v);
}
show('Ids', 'Site LIKE :v', new List<Id>{ top.Id });
show('Ids not', '(NOT Site LIKE :v)', new List<Id>{ top.Id });
show('Id set', 'Site LIKE :v', new Set<Id>{ top.Id });
show('Ids with null', 'Site LIKE :v', new List<Id>{ null, top.Id });
show('single Id', 'Site LIKE :v', top.Id);
Database.rollback(sp);
