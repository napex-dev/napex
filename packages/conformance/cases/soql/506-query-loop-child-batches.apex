// A for loop over a query with a child query: how many parents each list holds, which child rows are at hand, and the query rows counted, by the children of each parent.
void make(List<Integer> kids) {
    List<Opportunity> parents = new List<Opportunity>();
    for (Integer i = 0; i < kids.size(); i++) parents.add(new Opportunity(Name = 'Sbp' + String.valueOf(i).leftPad(3, '0'), StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1)));
    insert parents;
    List<Task> rows = new List<Task>();
    for (Integer i = 0; i < kids.size(); i++) for (Integer k = 0; k < kids[i]; k++) rows.add(new Task(Subject = 'Sbp', WhatId = parents[i].Id));
    insert rows;
}
String held(Opportunity o) {
    try {
        return String.valueOf(o.Tasks.size());
    } catch (QueryException e) {
        return 'incomplete';
    }
}
void ask(List<Integer> kids) {
    make(kids);
    String label = kids.size() > 20 ? kids.size() + ' parents' : String.valueOf(kids);
    Integer before = Limits.getQueryRows();
    String shown = '';
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        List<String> sizes = new List<String>();
        Integer counted = Limits.getQueryRows() - before;
        if (kids.size() <= 20) for (Opportunity o : page) sizes.add(held(o));
        shown += ' | ' + page.size() + ' ' + sizes + ' ' + counted;
    }
    System.debug(label + ' lists' + shown);
    before = Limits.getQueryRows();
    shown = '';
    Integer last = -1;
    Integer seen = 0;
    for (Opportunity o : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        seen++;
        Integer counted = Limits.getQueryRows() - before;
        String size = held(o);
        Integer later = Limits.getQueryRows() - before;
        if (kids.size() <= 20 || counted != last) shown += ' | ' + seen + ' ' + size + ' ' + counted + ' ' + later;
        last = counted;
    }
    System.debug(label + ' records' + shown);
    before = Limits.getQueryRows();
    shown = '';
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        for (Opportunity o : page) {
            if (kids.size() > 20) break;
            Integer n = 0;
            for (Task t : o.Tasks) n++;
            shown += ' | ' + n + ' ' + (Limits.getQueryRows() - before);
        }
    }
    System.debug(label + ' looped' + shown);
    delete [SELECT Id FROM Task WHERE Subject = 'Sbp'];
    delete [SELECT Id FROM Opportunity WHERE Name LIKE 'Sbp%'];
}
ask(new List<Integer>{ 198, 0, 0 });
ask(new List<Integer>{ 199, 0 });
ask(new List<Integer>{ 200, 0 });
ask(new List<Integer>{ 201, 0 });
// next transaction
void make(List<Integer> kids) {
    List<Opportunity> parents = new List<Opportunity>();
    for (Integer i = 0; i < kids.size(); i++) parents.add(new Opportunity(Name = 'Sbp' + String.valueOf(i).leftPad(3, '0'), StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1)));
    insert parents;
    List<Task> rows = new List<Task>();
    for (Integer i = 0; i < kids.size(); i++) for (Integer k = 0; k < kids[i]; k++) rows.add(new Task(Subject = 'Sbp', WhatId = parents[i].Id));
    insert rows;
}
String held(Opportunity o) {
    try {
        return String.valueOf(o.Tasks.size());
    } catch (QueryException e) {
        return 'incomplete';
    }
}
void ask(List<Integer> kids) {
    make(kids);
    String label = kids.size() > 20 ? kids.size() + ' parents' : String.valueOf(kids);
    Integer before = Limits.getQueryRows();
    String shown = '';
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        List<String> sizes = new List<String>();
        Integer counted = Limits.getQueryRows() - before;
        if (kids.size() <= 20) for (Opportunity o : page) sizes.add(held(o));
        shown += ' | ' + page.size() + ' ' + sizes + ' ' + counted;
    }
    System.debug(label + ' lists' + shown);
    before = Limits.getQueryRows();
    shown = '';
    Integer last = -1;
    Integer seen = 0;
    for (Opportunity o : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        seen++;
        Integer counted = Limits.getQueryRows() - before;
        String size = held(o);
        Integer later = Limits.getQueryRows() - before;
        if (kids.size() <= 20 || counted != last) shown += ' | ' + seen + ' ' + size + ' ' + counted + ' ' + later;
        last = counted;
    }
    System.debug(label + ' records' + shown);
    before = Limits.getQueryRows();
    shown = '';
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        for (Opportunity o : page) {
            if (kids.size() > 20) break;
            Integer n = 0;
            for (Task t : o.Tasks) n++;
            shown += ' | ' + n + ' ' + (Limits.getQueryRows() - before);
        }
    }
    System.debug(label + ' looped' + shown);
    delete [SELECT Id FROM Task WHERE Subject = 'Sbp'];
    delete [SELECT Id FROM Opportunity WHERE Name LIKE 'Sbp%'];
}
ask(new List<Integer>{ 0, 199, 0 });
ask(new List<Integer>{ 100, 99, 98 });
ask(new List<Integer>{ 60, 60, 60, 60, 0 });
// next transaction
void make(List<Integer> kids) {
    List<Opportunity> parents = new List<Opportunity>();
    for (Integer i = 0; i < kids.size(); i++) parents.add(new Opportunity(Name = 'Sbp' + String.valueOf(i).leftPad(3, '0'), StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1)));
    insert parents;
    List<Task> rows = new List<Task>();
    for (Integer i = 0; i < kids.size(); i++) for (Integer k = 0; k < kids[i]; k++) rows.add(new Task(Subject = 'Sbp', WhatId = parents[i].Id));
    insert rows;
}
String held(Opportunity o) {
    try {
        return String.valueOf(o.Tasks.size());
    } catch (QueryException e) {
        return 'incomplete';
    }
}
void ask(List<Integer> kids) {
    make(kids);
    String label = kids.size() > 20 ? kids.size() + ' parents' : String.valueOf(kids);
    Integer before = Limits.getQueryRows();
    String shown = '';
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        List<String> sizes = new List<String>();
        Integer counted = Limits.getQueryRows() - before;
        if (kids.size() <= 20) for (Opportunity o : page) sizes.add(held(o));
        shown += ' | ' + page.size() + ' ' + sizes + ' ' + counted;
    }
    System.debug(label + ' lists' + shown);
    before = Limits.getQueryRows();
    shown = '';
    Integer last = -1;
    Integer seen = 0;
    for (Opportunity o : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        seen++;
        Integer counted = Limits.getQueryRows() - before;
        String size = held(o);
        Integer later = Limits.getQueryRows() - before;
        if (kids.size() <= 20 || counted != last) shown += ' | ' + seen + ' ' + size + ' ' + counted + ' ' + later;
        last = counted;
    }
    System.debug(label + ' records' + shown);
    before = Limits.getQueryRows();
    shown = '';
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        for (Opportunity o : page) {
            if (kids.size() > 20) break;
            Integer n = 0;
            for (Task t : o.Tasks) n++;
            shown += ' | ' + n + ' ' + (Limits.getQueryRows() - before);
        }
    }
    System.debug(label + ' looped' + shown);
    delete [SELECT Id FROM Task WHERE Subject = 'Sbp'];
    delete [SELECT Id FROM Opportunity WHERE Name LIKE 'Sbp%'];
}
ask(new List<Integer>{ 250, 250 });
// next transaction
void make(List<Integer> kids) {
    List<Opportunity> parents = new List<Opportunity>();
    for (Integer i = 0; i < kids.size(); i++) parents.add(new Opportunity(Name = 'Sbp' + String.valueOf(i).leftPad(3, '0'), StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1)));
    insert parents;
    List<Task> rows = new List<Task>();
    for (Integer i = 0; i < kids.size(); i++) for (Integer k = 0; k < kids[i]; k++) rows.add(new Task(Subject = 'Sbp', WhatId = parents[i].Id));
    insert rows;
}
String held(Opportunity o) {
    try {
        return String.valueOf(o.Tasks.size());
    } catch (QueryException e) {
        return 'incomplete';
    }
}
void ask(List<Integer> kids) {
    make(kids);
    String label = kids.size() > 20 ? kids.size() + ' parents' : String.valueOf(kids);
    Integer before = Limits.getQueryRows();
    String shown = '';
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        List<String> sizes = new List<String>();
        Integer counted = Limits.getQueryRows() - before;
        if (kids.size() <= 20) for (Opportunity o : page) sizes.add(held(o));
        shown += ' | ' + page.size() + ' ' + sizes + ' ' + counted;
    }
    System.debug(label + ' lists' + shown);
    before = Limits.getQueryRows();
    shown = '';
    Integer last = -1;
    Integer seen = 0;
    for (Opportunity o : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        seen++;
        Integer counted = Limits.getQueryRows() - before;
        String size = held(o);
        Integer later = Limits.getQueryRows() - before;
        if (kids.size() <= 20 || counted != last) shown += ' | ' + seen + ' ' + size + ' ' + counted + ' ' + later;
        last = counted;
    }
    System.debug(label + ' records' + shown);
    before = Limits.getQueryRows();
    shown = '';
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        for (Opportunity o : page) {
            if (kids.size() > 20) break;
            Integer n = 0;
            for (Task t : o.Tasks) n++;
            shown += ' | ' + n + ' ' + (Limits.getQueryRows() - before);
        }
    }
    System.debug(label + ' looped' + shown);
    delete [SELECT Id FROM Task WHERE Subject = 'Sbp'];
    delete [SELECT Id FROM Opportunity WHERE Name LIKE 'Sbp%'];
}
List<Integer> none = new List<Integer>();
for (Integer i = 0; i < 250; i++) none.add(0);
ask(none);
