// A for loop over the child rows of a record with a list as its variable: the sizes of the lists and the query rows counted, in and out of a loop over the parents.
List<Integer> kids = new List<Integer>{ 0, 1, 200, 201, 450 };
List<Opportunity> parents = new List<Opportunity>();
for (Integer n : kids) parents.add(new Opportunity(Name = 'Sbp' + String.valueOf(n).leftPad(3, '0'), StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1)));
insert parents;
List<Task> rows = new List<Task>();
for (Integer i = 0; i < kids.size(); i++) for (Integer k = 0; k < kids[i]; k++) rows.add(new Task(Subject = 'Sbp', WhatId = parents[i].Id));
insert rows;
void ask(String label, Opportunity o) {
    Integer before = Limits.getQueryRows();
    String shown = label + ' ' + o.Name;
    try {
        for (List<Task> page : o.Tasks) shown += ' | ' + page.size() + ' ' + (Limits.getQueryRows() - before);
        shown += ' | after ' + (Limits.getQueryRows() - before);
    } catch (Exception e) {
        shown += ' ' + e.getTypeName() + ': ' + e.getMessage();
    }
    System.debug(shown);
    shown = label + ' getSObjects ' + o.Name;
    try {
        for (List<SObject> page : o.getSObjects('Tasks')) shown += ' | ' + page.size();
    } catch (Exception e) {
        shown += ' ' + e.getTypeName() + ': ' + e.getMessage();
    }
    System.debug(shown);
    before = Limits.getQueryRows();
    shown = label + ' records ' + o.Name;
    Integer seen = 0;
    Integer counted = -1;
    try {
        for (Task t : o.Tasks) {
            seen++;
            if (Limits.getQueryRows() - before != counted) {
                counted = Limits.getQueryRows() - before;
                shown += ' | ' + seen + ' ' + counted;
            }
        }
        shown += ' | after ' + seen;
    } catch (Exception e) {
        shown += ' ' + e.getTypeName() + ': ' + e.getMessage();
    }
    System.debug(shown);
}
List<Opportunity> all = [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name];
for (Opportunity o : all) ask('list', o);
for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) for (Opportunity o : page) ask('in lists', o);
for (Opportunity o : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) ask('in records', o);
ask('new', new Opportunity(Name = 'unsaved'));
ask('not queried', [SELECT Name FROM Opportunity WHERE Name = 'Sbp001']);
for (Opportunity o : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name = 'Sbp450']) {
    for (List<Task> page : o.Tasks) break;
    Integer seen = 0;
    for (Task t : o.Tasks) seen++;
    System.debug('second loop ' + seen);
    seen = 0;
    try {
        for (SObject t : o.getSObjects('Tasks')) seen++;
        System.debug('getSObjects records ' + seen);
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
delete rows;
delete parents;
