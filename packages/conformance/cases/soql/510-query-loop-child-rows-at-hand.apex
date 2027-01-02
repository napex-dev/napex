// A for loop over a query with two or three child queries: how many rows of each child are at hand, by the rows of all of them, and where the list ends.
List<Opportunity> parents = new List<Opportunity>();
List<Task> taskRows = new List<Task>();
List<Event> eventRows = new List<Event>();
List<Note> noteRows = new List<Note>();
void add(List<Integer> kids) {
    Opportunity o = new Opportunity(Name = 'Sbp' + String.valueOf(parents.size()).leftPad(2, '0'), StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1));
    insert o;
    parents.add(o);
    for (Integer i = 0; i < kids[0]; i++) taskRows.add(new Task(Subject = 'Sbp', WhatId = o.Id));
    for (Integer i = 0; i < kids[1]; i++) eventRows.add(new Event(Subject = 'Sbp', WhatId = o.Id, DurationInMinutes = 10, ActivityDateTime = DateTime.newInstance(2030, 1, 1)));
    for (Integer i = 0; i < kids[2]; i++) noteRows.add(new Note(Title = 'Sbp', ParentId = o.Id));
}
String tasks(Opportunity o) {
    Integer first = -1;
    Integer all = 0;
    for (List<Task> page : o.Tasks) {
        if (first < 0) first = page.size();
        all += page.size();
    }
    return first + ' of ' + all;
}
String events(Opportunity o) {
    Integer first = -1;
    Integer all = 0;
    for (List<Event> page : o.Events) {
        if (first < 0) first = page.size();
        all += page.size();
    }
    return first + ' of ' + all;
}
String notes(Opportunity o) {
    Integer first = -1;
    Integer all = 0;
    for (List<Note> page : o.Notes) {
        if (first < 0) first = page.size();
        all += page.size();
    }
    return first + ' of ' + all;
}
void ask() {
    insert taskRows;
    insert eventRows;
    insert noteRows;
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks), (SELECT Id FROM Events) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        String shown = 'two: ' + page.size();
        for (Opportunity o : page) shown += ' | ' + tasks(o) + ', ' + events(o);
        System.debug(shown);
    }
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Events), (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        String shown = 'two, events first: ' + page.size();
        for (Opportunity o : page) shown += ' | ' + tasks(o) + ', ' + events(o);
        System.debug(shown);
    }
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks), (SELECT Id FROM Events), (SELECT Id FROM Notes) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        String shown = 'three: ' + page.size();
        for (Opportunity o : page) shown += ' | ' + tasks(o) + ', ' + events(o) + ', ' + notes(o);
        System.debug(shown);
    }
    delete [SELECT Id FROM Task WHERE Subject = 'Sbp'];
    delete [SELECT Id FROM Event WHERE Subject = 'Sbp'];
    delete [SELECT Id FROM Note WHERE Title = 'Sbp'];
    delete parents;
}
add(new List<Integer>{ 199, 0, 0 });
add(new List<Integer>{ 200, 0, 0 });
add(new List<Integer>{ 100, 100, 0 });
add(new List<Integer>{ 101, 98, 0 });
ask();
// next transaction
List<Opportunity> parents = new List<Opportunity>();
List<Task> taskRows = new List<Task>();
List<Event> eventRows = new List<Event>();
List<Note> noteRows = new List<Note>();
void add(List<Integer> kids) {
    Opportunity o = new Opportunity(Name = 'Sbp' + String.valueOf(parents.size()).leftPad(2, '0'), StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1));
    insert o;
    parents.add(o);
    for (Integer i = 0; i < kids[0]; i++) taskRows.add(new Task(Subject = 'Sbp', WhatId = o.Id));
    for (Integer i = 0; i < kids[1]; i++) eventRows.add(new Event(Subject = 'Sbp', WhatId = o.Id, DurationInMinutes = 10, ActivityDateTime = DateTime.newInstance(2030, 1, 1)));
    for (Integer i = 0; i < kids[2]; i++) noteRows.add(new Note(Title = 'Sbp', ParentId = o.Id));
}
String tasks(Opportunity o) {
    Integer first = -1;
    Integer all = 0;
    for (List<Task> page : o.Tasks) {
        if (first < 0) first = page.size();
        all += page.size();
    }
    return first + ' of ' + all;
}
String events(Opportunity o) {
    Integer first = -1;
    Integer all = 0;
    for (List<Event> page : o.Events) {
        if (first < 0) first = page.size();
        all += page.size();
    }
    return first + ' of ' + all;
}
String notes(Opportunity o) {
    Integer first = -1;
    Integer all = 0;
    for (List<Note> page : o.Notes) {
        if (first < 0) first = page.size();
        all += page.size();
    }
    return first + ' of ' + all;
}
void ask() {
    insert taskRows;
    insert eventRows;
    insert noteRows;
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks), (SELECT Id FROM Events) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        String shown = 'two: ' + page.size();
        for (Opportunity o : page) shown += ' | ' + tasks(o) + ', ' + events(o);
        System.debug(shown);
    }
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Events), (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        String shown = 'two, events first: ' + page.size();
        for (Opportunity o : page) shown += ' | ' + tasks(o) + ', ' + events(o);
        System.debug(shown);
    }
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks), (SELECT Id FROM Events), (SELECT Id FROM Notes) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        String shown = 'three: ' + page.size();
        for (Opportunity o : page) shown += ' | ' + tasks(o) + ', ' + events(o) + ', ' + notes(o);
        System.debug(shown);
    }
    delete [SELECT Id FROM Task WHERE Subject = 'Sbp'];
    delete [SELECT Id FROM Event WHERE Subject = 'Sbp'];
    delete [SELECT Id FROM Note WHERE Title = 'Sbp'];
    delete parents;
}
add(new List<Integer>{ 67, 66, 66 });
add(new List<Integer>{ 67, 67, 67 });
add(new List<Integer>{ 250, 1, 1 });
add(new List<Integer>{ 10, 10, 150 });
ask();
// next transaction
List<Opportunity> parents = new List<Opportunity>();
List<Task> taskRows = new List<Task>();
List<Event> eventRows = new List<Event>();
List<Note> noteRows = new List<Note>();
void add(List<Integer> kids) {
    Opportunity o = new Opportunity(Name = 'Sbp' + String.valueOf(parents.size()).leftPad(2, '0'), StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1));
    insert o;
    parents.add(o);
    for (Integer i = 0; i < kids[0]; i++) taskRows.add(new Task(Subject = 'Sbp', WhatId = o.Id));
    for (Integer i = 0; i < kids[1]; i++) eventRows.add(new Event(Subject = 'Sbp', WhatId = o.Id, DurationInMinutes = 10, ActivityDateTime = DateTime.newInstance(2030, 1, 1)));
    for (Integer i = 0; i < kids[2]; i++) noteRows.add(new Note(Title = 'Sbp', ParentId = o.Id));
}
String tasks(Opportunity o) {
    Integer first = -1;
    Integer all = 0;
    for (List<Task> page : o.Tasks) {
        if (first < 0) first = page.size();
        all += page.size();
    }
    return first + ' of ' + all;
}
String events(Opportunity o) {
    Integer first = -1;
    Integer all = 0;
    for (List<Event> page : o.Events) {
        if (first < 0) first = page.size();
        all += page.size();
    }
    return first + ' of ' + all;
}
String notes(Opportunity o) {
    Integer first = -1;
    Integer all = 0;
    for (List<Note> page : o.Notes) {
        if (first < 0) first = page.size();
        all += page.size();
    }
    return first + ' of ' + all;
}
void ask() {
    insert taskRows;
    insert eventRows;
    insert noteRows;
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks), (SELECT Id FROM Events) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        String shown = 'two: ' + page.size();
        for (Opportunity o : page) shown += ' | ' + tasks(o) + ', ' + events(o);
        System.debug(shown);
    }
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Events), (SELECT Id FROM Tasks) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        String shown = 'two, events first: ' + page.size();
        for (Opportunity o : page) shown += ' | ' + tasks(o) + ', ' + events(o);
        System.debug(shown);
    }
    for (List<Opportunity> page : [SELECT Name, (SELECT Id FROM Tasks), (SELECT Id FROM Events), (SELECT Id FROM Notes) FROM Opportunity WHERE Name LIKE 'Sbp%' ORDER BY Name]) {
        String shown = 'three: ' + page.size();
        for (Opportunity o : page) shown += ' | ' + tasks(o) + ', ' + events(o) + ', ' + notes(o);
        System.debug(shown);
    }
    delete [SELECT Id FROM Task WHERE Subject = 'Sbp'];
    delete [SELECT Id FROM Event WHERE Subject = 'Sbp'];
    delete [SELECT Id FROM Note WHERE Title = 'Sbp'];
    delete parents;
}
add(new List<Integer>{ 0, 0, 0 });
add(new List<Integer>{ 0, 150, 0 });
add(new List<Integer>{ 20, 20, 20 });
add(new List<Integer>{ 1, 0, 0 });
ask();
