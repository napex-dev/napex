// A for loop over a query with a list as its variable: what a later list holds when its rows change, leave the filter and the order, are deleted or are added in the first round.
Opportunity parent = new Opportunity(Name = 'Sbp parent', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1));
insert parent;
List<Task> rows = new List<Task>();
for (Integer i = 0; i < 450; i++) rows.add(new Task(Subject = 'Sbp' + String.valueOf(i).leftPad(3, '0'), WhatId = parent.Id));
insert rows;
Integer rounds = 0;
for (List<Task> page : [SELECT Subject, Priority, TYPEOF What WHEN Opportunity THEN StageName END FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject]) {
    rounds++;
    System.debug(rounds + ' ' + page.size() + ' ' + page[0].Subject + ' to ' + page[page.size() - 1].Subject + ' ' + page[0].Priority + ' ' + ((Opportunity) page[0].What).StageName);
    if (rounds > 1) continue;
    for (Integer i = 0; i < rows.size(); i++) {
        rows[i].Priority = 'High';
        rows[i].Subject = 'Gone' + String.valueOf(900 - i);
    }
    update rows;
    parent.StageName = 'Closed Won';
    update parent;
    insert new Task(Subject = 'Sbp999');
    List<Task> some = new List<Task>();
    for (Integer i = 0; i < rows.size(); i += 10) some.add(rows[i]);
    delete some;
}
