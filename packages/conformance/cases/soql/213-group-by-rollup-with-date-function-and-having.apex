insert new List<Opportunity>{
    new Opportunity(Name = 'Sb R1', StageName = 'Prospecting', Type = 'New Customer', Amount = 10, CloseDate = Date.newInstance(2025, 3, 1)),
    new Opportunity(Name = 'Sb R2', StageName = 'Prospecting', Type = 'Existing Customer - Upgrade', Amount = 20, CloseDate = Date.newInstance(2025, 4, 1)),
    new Opportunity(Name = 'Sb R3', StageName = 'Closed Won', Type = 'New Customer', Amount = 30, CloseDate = Date.newInstance(2026, 5, 1)),
    new Opportunity(Name = 'Sb R4', StageName = 'Closed Won', Amount = 40, CloseDate = Date.newInstance(2026, 6, 1))
};
List<String> rows = new List<String>();
for (AggregateResult ar : Database.query('SELECT StageName st, CALENDAR_YEAR(CloseDate) y, COUNT(Id) c, SUM(Amount) s FROM Opportunity WHERE Name LIKE \'Sb R%\' GROUP BY ROLLUP (StageName, CALENDAR_YEAR(CloseDate)) HAVING StageName != null')) {
    rows.add(ar.get('st') + ' | ' + ar.get('y') + ' | ' + ar.get('c') + ' | ' + ar.get('s'));
}
rows.sort();
for (String r : rows) System.debug(r);
System.debug('--');
// ORDER BY a picklist sorts by the picklist's order; the grand total's null comes first.
for (AggregateResult ar : [SELECT StageName st, COUNT(Id) c FROM Opportunity WHERE Name LIKE 'Sb R%' GROUP BY ROLLUP(StageName) ORDER BY StageName]) {
    System.debug(ar.get('st') + ' | ' + ar.get('c'));
}
