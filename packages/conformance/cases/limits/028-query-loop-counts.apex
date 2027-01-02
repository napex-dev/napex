// The queries and query rows a for loop over a query counts, in each round and after it, with a list, a record and a break.
List<Task> rows = new List<Task>();
for (Integer i = 0; i < 450; i++) rows.add(new Task(Subject = 'Sbp' + String.valueOf(i).leftPad(3, '0')));
insert rows;
Integer n;
Integer q = Limits.getQueries();
Integer r = Limits.getQueryRows();
for (List<Task> page : [SELECT Id FROM Task WHERE Subject LIKE 'Sbp%']) System.debug('list ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
System.debug('list after ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
q = Limits.getQueries();
r = Limits.getQueryRows();
for (List<Task> page : Database.query('SELECT Id FROM Task WHERE Subject LIKE \'Sbp%\'')) System.debug('text ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
System.debug('text after ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
q = Limits.getQueries();
r = Limits.getQueryRows();
n = 0;
for (SObject t : Database.queryWithBinds('SELECT Id FROM Task WHERE Subject LIKE :s', new Map<String, Object>{ 's' => 'Sbp%' }, AccessLevel.USER_MODE)) {
    n++;
    if (n == 1 || n == 200 || n == 201 || n == 401 || n == 450) System.debug('binds ' + n + ' ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
}
q = Limits.getQueries();
r = Limits.getQueryRows();
n = 0;
for (Task t : [SELECT Id FROM Task WHERE Subject LIKE 'Sbp%']) {
    n++;
    if (n == 1 || n == 200 || n == 201 || n == 401 || n == 450) System.debug('record ' + n + ' ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
}
q = Limits.getQueries();
r = Limits.getQueryRows();
n = 0;
for (Task t : Database.query('SELECT Id FROM Task WHERE Subject LIKE \'Sbp%\'')) {
    n++;
    if (n == 1 || n == 200 || n == 201 || n == 401 || n == 450) System.debug('record text ' + n + ' ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
}
q = Limits.getQueries();
r = Limits.getQueryRows();
for (List<Task> page : [SELECT Id FROM Task WHERE Subject LIKE 'Sbp%']) break;
System.debug('list break ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
r = Limits.getQueryRows();
for (Task t : [SELECT Id FROM Task WHERE Subject LIKE 'Sbp%']) break;
System.debug('record break ' + (Limits.getQueryRows() - r));
q = Limits.getQueries();
r = Limits.getQueryRows();
for (List<Task> page : [SELECT Id FROM Task WHERE Subject = 'Sbp none']) System.debug('round');
System.debug('no rows ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
delete rows;
