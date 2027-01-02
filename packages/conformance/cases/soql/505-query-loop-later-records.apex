// A for loop over a query with a record as its variable reads the first 200 rows and then all the others: what those hold when rows change, are deleted or are added in the first round. A list loop ends at a batch whose rows are all deleted.
List<Task> rows = new List<Task>();
for (Integer i = 0; i < 650; i++) rows.add(new Task(Subject = 'Sbp' + String.valueOf(i).leftPad(3, '0')));
insert rows;
List<Task> third = new List<Task>();
for (Integer i = 400; i < 600; i++) third.add(rows[i]);
Integer seen = 0;
Integer before = Limits.getQueryRows();
Integer counted = -1;
for (Task t : Database.query('SELECT Subject, Priority FROM Task WHERE Subject LIKE \'Sbp%\' ORDER BY Subject')) {
    seen++;
    if (Limits.getQueryRows() - before != counted) {
        counted = Limits.getQueryRows() - before;
        System.debug('record ' + seen + ' ' + t.Subject + ' ' + t.Priority + ' ' + counted);
    }
    if (seen > 1) continue;
    for (Task row : rows) row.Priority = 'High';
    update rows;
    insert new Task(Subject = 'Sbp999');
    delete third;
}
System.debug('records ' + seen);
undelete third;
Integer rounds = 0;
before = Limits.getQueryRows();
for (List<Task> page : [SELECT Subject FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject]) {
    rounds++;
    System.debug('list ' + rounds + ' ' + page.size() + ' ' + page[0].Subject + ' ' + (Limits.getQueryRows() - before));
    if (rounds == 1) delete third;
}
