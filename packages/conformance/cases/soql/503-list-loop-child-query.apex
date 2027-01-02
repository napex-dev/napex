// A for loop over a query with a child query and a list as its variable: the sizes of the lists, the child rows and the counts, with few and many children.
List<Opportunity> parents = new List<Opportunity>();
for (Integer i = 0; i < 250; i++) parents.add(new Opportunity(Name = 'Sbp' + String.valueOf(i).leftPad(3, '0'), StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1)));
insert parents;
List<Task> kids = new List<Task>();
for (Integer i = 0; i < 250; i++) for (Integer k = 0; k < 2; k++) kids.add(new Task(Subject = 'Sbp few', WhatId = parents[i].Id));
insert kids;
Integer q = Limits.getQueries();
Integer r = Limits.getQueryRows();
for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
    Integer held = 0;
    for (Opportunity o : page) held += o.Tasks.size();
    System.debug('few ' + page.size() + ' ' + page[0].Name + ' ' + held + ' ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
}
q = Limits.getQueries();
r = Limits.getQueryRows();
for (List<Opportunity> page : Database.query('SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE \'Sbp%\' ORDER BY Name')) System.debug('few text ' + page.size() + ' ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
List<Task> more = new List<Task>();
for (Integer i = 0; i < 450; i++) more.add(new Task(Subject = 'Sbp many', WhatId = parents[3].Id));
insert more;
q = Limits.getQueries();
r = Limits.getQueryRows();
for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
    System.debug('many ' + page.size() + ' ' + page[0].Name + ' ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
    for (Opportunity o : page) {
        if (o.Name != 'Sbp003') continue;
        Integer held = 0;
        for (Task t : o.Tasks) held++;
        System.debug('looped ' + held + ' ' + (Limits.getQueries() - q) + ' ' + (Limits.getQueryRows() - r));
        try {
            System.debug('size ' + o.Tasks.size());
        } catch (Exception e) {
            System.debug(e.getTypeName() + ': ' + e.getMessage());
        }
        try {
            List<Task> assigned = o.Tasks;
            System.debug('assigned ' + assigned.size());
        } catch (Exception e) {
            System.debug(e.getTypeName() + ': ' + e.getMessage());
        }
        try {
            System.debug('getSObjects ' + o.getSObjects('Tasks').size());
        } catch (Exception e) {
            System.debug(e.getTypeName() + ': ' + e.getMessage());
        }
    }
}
for (Opportunity o : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
    if (o.Name != 'Sbp003') continue;
    try {
        System.debug('record size ' + o.Tasks.size());
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
Opportunity one = [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name = 'Sbp003'];
System.debug('outside a loop ' + one.Tasks.size());
delete kids;
delete more;
delete parents;
