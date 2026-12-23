// CALENDAR_YEAR(field) with an alias in SELECT, grouped by the same function, and used for ordering and in the result.
insert new List<Opportunity>{
    new Opportunity(Name = 'Cya 1', StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 3, 15), Amount = 10),
    new Opportunity(Name = 'Cya 2', StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 11, 2), Amount = 20),
    new Opportunity(Name = 'Cya 3', StageName = 'Closed Won', CloseDate = Date.newInstance(2032, 1, 4), Amount = 5),
    new Opportunity(Name = 'Cya 4', StageName = 'Prospecting', CloseDate = Date.newInstance(2032, 12, 31), Amount = null)
};
try {
    for (AggregateResult r : [SELECT CALENDAR_YEAR(CloseDate) yr, SUM(Amount) total FROM Opportunity WHERE Name LIKE 'Cya %' GROUP BY CALENDAR_YEAR(CloseDate) ORDER BY CALENDAR_YEAR(CloseDate)]) {
        Object yr = r.get('yr');
        Object total = r.get('total');
        System.debug('yr ' + yr + ' ' + (yr instanceof Integer) + ' total ' + total);
    }
} catch (Exception e) { System.debug('alias: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    for (AggregateResult r : [SELECT CALENDAR_YEAR(CloseDate) yr, StageName stage, SUM(Amount) total FROM Opportunity WHERE Name LIKE 'Cya %' GROUP BY CALENDAR_YEAR(CloseDate), StageName ORDER BY CALENDAR_YEAR(CloseDate), StageName]) {
        System.debug('yr ' + r.get('yr') + ' stage ' + r.get('stage') + ' total ' + r.get('total'));
    }
} catch (Exception e) { System.debug('two groups: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    for (AggregateResult r : [SELECT CALENDAR_YEAR(CloseDate) FROM Opportunity WHERE Name LIKE 'Cya %' GROUP BY CALENDAR_YEAR(CloseDate) ORDER BY CALENDAR_YEAR(CloseDate)]) {
        System.debug('no alias keys ' + r.getPopulatedFieldsAsMap().keySet() + ' ' + r.get('expr0'));
    }
} catch (Exception e) { System.debug('no alias: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    for (AggregateResult r : [SELECT CALENDAR_YEAR(CloseDate) yr, COUNT(Id) n FROM Opportunity WHERE Name LIKE 'Cya %' AND CALENDAR_YEAR(CloseDate) = 2032 GROUP BY CALENDAR_YEAR(CloseDate)]) {
        System.debug('filtered ' + r.get('yr') + ' ' + r.get('n'));
    }
} catch (Exception e) { System.debug('filtered: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    for (AggregateResult r : [SELECT CALENDAR_YEAR(CloseDate) yr, COUNT(Id) n FROM Opportunity WHERE Name LIKE 'Cya %' GROUP BY CALENDAR_YEAR(CloseDate) HAVING COUNT(Id) > 1]) {
        System.debug('having ' + r.get('yr') + ' ' + r.get('n'));
    }
} catch (Exception e) { System.debug('having: ' + e.getTypeName() + ': ' + e.getMessage()); }
delete [SELECT Id FROM Opportunity WHERE Name LIKE 'Cya %'];
