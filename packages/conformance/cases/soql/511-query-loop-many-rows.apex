// The query rows a for loop over 2300 rows counts as it goes: with a record as its variable the second batch holds all the others.
List<Task> rows = new List<Task>();
for (Integer i = 0; i < 2300; i++) rows.add(new Task(Subject = 'Sbp' + String.valueOf(i).leftPad(4, '0')));
insert rows;
Integer before = Limits.getQueryRows();
Integer counted = -1;
Integer seen = 0;
for (Task t : [SELECT Id FROM Task WHERE Subject LIKE 'Sbp%']) {
    seen++;
    if (Limits.getQueryRows() - before == counted) continue;
    counted = Limits.getQueryRows() - before;
    System.debug('record ' + seen + ' ' + counted);
}
before = Limits.getQueryRows();
seen = 0;
for (List<Task> page : [SELECT Id FROM Task WHERE Subject LIKE 'Sbp%']) {
    seen++;
    if (seen < 4 || seen > 10) System.debug('list ' + seen + ' ' + page.size() + ' ' + (Limits.getQueryRows() - before));
}
delete rows;
