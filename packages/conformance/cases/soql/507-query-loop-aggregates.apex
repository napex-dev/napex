// A for loop over an aggregate query: the sizes of the lists and the query rows counted, for one group and for 200, 201 and 450 groups.
List<Task> rows = new List<Task>();
for (Integer i = 0; i < 450; i++) rows.add(new Task(Subject = 'Sbp' + i));
insert rows;
Integer r = Limits.getQueryRows();
for (List<SObject> page : [SELECT COUNT(Id) n FROM Task WHERE Subject LIKE 'Sbp%']) System.debug('one ' + page + ' ' + (Limits.getQueryRows() - r));
r = Limits.getQueryRows();
for (List<AggregateResult> page : [SELECT Id, COUNT(Priority) n FROM Task WHERE Subject = 'Sbp none' GROUP BY Id]) System.debug('none ' + page + ' ' + (Limits.getQueryRows() - r));
for (Integer most : new List<Integer>{ 200, 201, 450 }) {
    r = Limits.getQueryRows();
    try {
        for (List<AggregateResult> page : [SELECT Id, COUNT(Priority) n FROM Task WHERE Subject LIKE 'Sbp%' GROUP BY Id LIMIT :most]) System.debug(most + ' brackets ' + page.size() + ' ' + (Limits.getQueryRows() - r));
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
    r = Limits.getQueryRows();
    try {
        for (List<AggregateResult> page : Database.query('SELECT Id, COUNT(Priority) n FROM Task WHERE Subject LIKE \'Sbp%\' GROUP BY Id LIMIT :most')) System.debug(most + ' text ' + page.size() + ' ' + (Limits.getQueryRows() - r));
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
    r = Limits.getQueryRows();
    Integer seen = 0;
    try {
        for (AggregateResult a : [SELECT Id, COUNT(Priority) n FROM Task WHERE Subject LIKE 'Sbp%' GROUP BY Id LIMIT :most]) {
            seen++;
            if (seen == 1 || seen == 200 || seen == 201) System.debug(most + ' record ' + seen + ' ' + (Limits.getQueryRows() - r));
        }
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
delete rows;
