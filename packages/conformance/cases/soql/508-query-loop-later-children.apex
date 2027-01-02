// A for loop over a query with a child query: the child rows of a later list when children are added, changed or deleted during the loop.
void make(List<Integer> kids) {
    List<Opportunity> parents = new List<Opportunity>();
    for (Integer i = 0; i < kids.size(); i++) parents.add(new Opportunity(Name = 'Sbp' + i, StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1)));
    insert parents;
    List<Task> rows = new List<Task>();
    for (Integer i = 0; i < kids.size(); i++) for (Integer k = 0; k < kids[i]; k++) rows.add(new Task(Subject = 'Sbp', WhatId = parents[i].Id));
    insert rows;
}
void ask(String how) {
    make(new List<Integer>{ 150, 150, 50, 50, 50, 50 });
    String shown = how;
    Integer rounds = 0;
    for (List<Opportunity> page : [SELECT Name, (SELECT Priority FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        rounds++;
        List<String> sizes = new List<String>();
        for (Opportunity o : page) {
            Integer high = 0;
            for (Task t : o.Tasks) if (t.Priority == 'High') high++;
            sizes.add(o.Name + ' ' + o.Tasks.size() + ' ' + high);
        }
        shown += ' | ' + sizes;
        if (rounds > 1) continue;
        List<Opportunity> later = [SELECT Id FROM Opportunity WHERE Name IN ('Sbp2', 'Sbp3', 'Sbp4', 'Sbp5') ORDER BY Name];
        if (how == 'change and add') {
            List<Task> more = new List<Task>();
            for (Integer i = 0; i < 60; i++) more.add(new Task(Subject = 'Sbp', WhatId = later[0].Id));
            insert more;
        }
        if (how == 'change and add') {
            List<Task> changed = [SELECT Id FROM Task WHERE WhatId = :later[0].Id];
            for (Task t : changed) t.Priority = 'High';
            update changed;
        }
        if (how == 'delete') delete [SELECT Id FROM Task WHERE WhatId = :later[0].Id];
        if (how == 'delete parent') delete later[0];
    }
    System.debug(shown);
    delete [SELECT Id FROM Task WHERE Subject = 'Sbp'];
    delete [SELECT Id FROM Opportunity WHERE Name LIKE 'Sbp%'];
}
for (String how : new List<String>{ 'change and add', 'delete', 'delete parent' }) ask(how);
