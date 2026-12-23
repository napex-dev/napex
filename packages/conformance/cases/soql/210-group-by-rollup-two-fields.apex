insert new List<Opportunity>{
    new Opportunity(Name = 'Sb R1', StageName = 'Prospecting', Type = 'New Customer', Amount = 10, CloseDate = Date.newInstance(2025, 3, 1)),
    new Opportunity(Name = 'Sb R2', StageName = 'Prospecting', Type = 'Existing Customer - Upgrade', Amount = 20, CloseDate = Date.newInstance(2025, 4, 1)),
    new Opportunity(Name = 'Sb R3', StageName = 'Closed Won', Type = 'New Customer', Amount = 30, CloseDate = Date.newInstance(2026, 5, 1)),
    new Opportunity(Name = 'Sb R4', StageName = 'Closed Won', Amount = 40, CloseDate = Date.newInstance(2026, 6, 1))
};
// The rows come in no order a query states, so they are sorted as text.
List<String> rows = new List<String>();
for (AggregateResult ar : [SELECT StageName st, Type ty, COUNT(Id) c, SUM(Amount) s FROM Opportunity WHERE Name LIKE 'Sb R%' GROUP BY ROLLUP(StageName, Type)]) {
    rows.add(ar.get('st') + ' | ' + ar.get('ty') + ' | ' + ar.get('c') + ' | ' + ar.get('s'));
}
rows.sort();
System.debug(rows.size());
for (String r : rows) System.debug(r);
