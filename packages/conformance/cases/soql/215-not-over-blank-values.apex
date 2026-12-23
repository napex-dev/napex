// NOT over a comparison whose field is blank: which operators' negations find the row. Rows: `blank` has no number, date or text; `low` and `high` have them.
insert new List<Account>{
    new Account(Name = 'blank'),
    new Account(Name = 'low', NumberOfEmployees = 1, Site = 'a'),
    new Account(Name = 'high', NumberOfEmployees = 9, Site = 'z')
};
void show(String where_x) {
    List<String> names = new List<String>();
    for (Account a : Database.query('SELECT Name FROM Account WHERE ' + where_x + ' ORDER BY Name')) names.add(a.Name);
    System.debug(where_x + ' -> ' + String.join(names, ','));
}
show('(NOT NumberOfEmployees > 5)');
show('(NOT NumberOfEmployees >= 5)');
show('(NOT NumberOfEmployees < 5)');
show('(NOT NumberOfEmployees <= 5)');
show('(NOT NumberOfEmployees = 1)');
show('(NOT NumberOfEmployees != 1)');
show('(NOT Site > \'m\')');
show('(NOT Site < \'m\')');
show('(NOT Site = \'a\')');
show('(NOT Site LIKE \'a%\')');
show('(NOT Site IN (\'a\'))');
show('(NOT Site NOT IN (\'a\'))');
show('(NOT (NumberOfEmployees > 5 AND Site = \'z\'))');
show('(NOT (NumberOfEmployees > 5 OR Site = \'a\'))');
show('(NOT (NOT NumberOfEmployees > 5))');
show('NumberOfEmployees > 5');
show('NumberOfEmployees <= 5');
show('Site <= \'m\'');
show('Site >= \'m\'');
show('Site < \'m\'');
show('Site > \'m\'');
show('(NOT Site >= \'m\')');
show('(NOT Site <= \'m\')');
