// Edges of a for loop over a query: child rows that change while they are read, a list kept after the loop, and what reads the child rows that are not at hand.
Opportunity parent = new Opportunity(Name = 'Sbp parent', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1));
insert parent;
List<Task> rows = new List<Task>();
for (Integer i = 0; i < 650; i++) rows.add(new Task(Subject = 'Sbp' + String.valueOf(i).leftPad(3, '0'), WhatId = parent.Id));
insert rows;
for (List<Opportunity> page : [SELECT Name, (SELECT Subject, Priority FROM Tasks ORDER BY Subject) FROM Opportunity WHERE Name = 'Sbp parent']) {
    Opportunity o = page[0];
    Integer rounds = 0;
    for (List<Task> kids : o.Tasks) {
        rounds++;
        System.debug('kids ' + rounds + ' ' + kids.size() + ' ' + kids[0].Subject + ' ' + kids[0].Priority);
        if (rounds > 1) continue;
        for (Task t : rows) t.Priority = 'High';
        update rows;
        List<Task> some = new List<Task>();
        for (Integer i = 0; i < 650; i += 10) some.add(rows[i]);
        delete some;
    }
    Integer seen = 0;
    for (SObject kid : o.getSObjects('Tasks')) seen++;
    System.debug('again ' + seen);
    try {
        System.debug('first ' + o.Tasks[0].Subject);
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        System.debug('empty ' + o.Tasks.isEmpty());
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        Opportunity copy = o.clone(true, true, true, true);
        seen = 0;
        for (Task t : copy.Tasks) seen++;
        System.debug('copy ' + seen);
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        System.debug('populated ' + o.getPopulatedFieldsAsMap().keySet());
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
try {
    for (List<Contact> page : parent.getSObjects('Tasks')) System.debug('unsaved ' + page);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Opportunity queried = [SELECT Id, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name = 'Sbp parent'];
List<Task> after;
for (List<Task> page : [SELECT Id FROM Task WHERE Subject LIKE 'Sbp%' LIMIT 2]) after = page;
after.add(new Task());
System.debug('kept ' + after.size());
for (List<Task> page : queried.Tasks) after = page;
after.add(new Task());
System.debug('kept children ' + after.size() + ' ' + queried.Tasks.size());
