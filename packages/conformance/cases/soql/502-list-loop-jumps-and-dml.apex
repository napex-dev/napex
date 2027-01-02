// A for loop over a query with a list as its variable: break, continue, DML, changes to the list and rows that change during the loop.
List<Task> rows = new List<Task>();
for (Integer i = 0; i < 450; i++) rows.add(new Task(Subject = 'Sbp' + String.valueOf(i).leftPad(3, '0')));
insert rows;
Integer rounds = 0;
for (List<Task> page : [SELECT Subject FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject]) {
    rounds++;
    if (rounds == 2) break;
}
System.debug('break ' + rounds);
Integer seen = 0;
for (List<Task> page : [SELECT Subject FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject]) {
    if (page[0].Subject == 'Sbp200') continue;
    seen += page.size();
}
System.debug('continue ' + seen);
List<List<Task>> kept = new List<List<Task>>();
for (List<Task> page : [SELECT Subject FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject]) kept.add(page);
System.debug('kept ' + kept.size() + ' ' + kept[0].size() + ' ' + kept[2].size() + ' ' + (kept[0] === kept[1]));
List<Integer> sizes = new List<Integer>();
for (List<Task> page : [SELECT Subject FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject]) {
    sizes.add(page.size());
    page.add(new Task());
    page.remove(0);
    page.clear();
    page = null;
}
System.debug('changed lists ' + sizes);
Integer dml = Limits.getDmlStatements();
for (List<Task> page : [SELECT Subject, Description FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject]) {
    for (Task t : page) t.Description = 'done';
    update page;
}
System.debug('updates ' + (Limits.getDmlStatements() - dml) + ' ' + [SELECT COUNT() FROM Task WHERE Subject LIKE 'Sbp%' AND Priority = 'Normal']);
rounds = 0;
for (List<Task> page : [SELECT Subject, Priority FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject]) {
    rounds++;
    if (rounds == 1) {
        for (Task t : rows) t.Priority = 'High';
        update rows;
    }
    System.debug('round ' + rounds + ' ' + page.size() + ' ' + page[0].Subject + ' ' + page[0].Priority);
}
rounds = 0;
for (Task t : [SELECT Subject, Priority FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject]) {
    rounds++;
    if (rounds == 1) {
        for (Task r : rows) r.Priority = 'Low';
        update rows;
    }
    if (Math.mod(rounds, 50) == 1) System.debug('row ' + rounds + ' ' + t.Subject + ' ' + t.Priority);
}
rounds = 0;
try {
    for (List<Task> page : [SELECT Subject FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject]) {
        rounds++;
        System.debug('deleting round ' + rounds + ' ' + page.size() + ' ' + page[0].Subject);
        if (rounds == 1) delete rows;
    }
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
System.debug('left ' + [SELECT COUNT() FROM Task WHERE Subject LIKE 'Sbp%']);
try {
    for (List<Task> page : Database.query(null)) System.debug('round');
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
