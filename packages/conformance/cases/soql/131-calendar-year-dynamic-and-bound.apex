// CALENDAR_YEAR on a date field in a dynamic query, grouped, with an alias, and with a bind variable in WHERE.
insert new List<Opportunity>{
    new Opportunity(Name = 'Cyd 1', StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 6, 1), Amount = 7),
    new Opportunity(Name = 'Cyd 2', StageName = 'Prospecting', CloseDate = Date.newInstance(2033, 6, 1), Amount = 9)
};
Integer fromYear = 2032;
try {
    for (AggregateResult r : [SELECT CALENDAR_YEAR(CloseDate) yr, SUM(Amount) total FROM Opportunity WHERE Name LIKE 'Cyd %' AND CALENDAR_YEAR(CloseDate) >= :fromYear GROUP BY CALENDAR_YEAR(CloseDate)]) {
        System.debug('bound ' + r.get('yr') + ' ' + r.get('total'));
    }
} catch (Exception e) { System.debug('bound: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    for (AggregateResult r : Database.query('SELECT CALENDAR_YEAR(CloseDate) yr, SUM(Amount) total FROM Opportunity WHERE Name LIKE \'Cyd %\' GROUP BY CALENDAR_YEAR(CloseDate) ORDER BY CALENDAR_YEAR(CloseDate)')) {
        System.debug('dynamic ' + r.get('yr') + ' ' + r.get('total'));
    }
} catch (Exception e) { System.debug('dynamic: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    List<AggregateResult> rows = [SELECT CALENDAR_YEAR(CloseDate) yr FROM Opportunity WHERE Name LIKE 'Cyd %' GROUP BY CALENDAR_YEAR(CloseDate)];
    Set<Integer> years = new Set<Integer>();
    for (AggregateResult r : rows) years.add((Integer) r.get('yr'));
    System.debug('cast to Integer ' + years);
} catch (Exception e) { System.debug('cast: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    for (AggregateResult r : [SELECT CALENDAR_YEAR(CreatedDate) yr, COUNT(Id) n FROM Opportunity WHERE Name LIKE 'Cyd %' GROUP BY CALENDAR_YEAR(CreatedDate)]) {
        System.debug('datetime field ' + (r.get('yr') == Date.today().year()) + ' ' + r.get('n'));
    }
} catch (Exception e) { System.debug('datetime: ' + e.getTypeName() + ': ' + e.getMessage()); }
delete [SELECT Id FROM Opportunity WHERE Name LIKE 'Cyd %'];
