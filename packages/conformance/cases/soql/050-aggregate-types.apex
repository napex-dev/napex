Account a = new Account(Name = 'Agg Ty Acc');
insert a;
insert new List<Opportunity>{
    new Opportunity(Name = 'Agg Ty 1', AccountId = a.Id, StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 3, 15), Amount = 10.50, Probability = 10, TotalOpportunityQuantity = 2.25),
    new Opportunity(Name = 'Agg Ty 2', AccountId = a.Id, StageName = 'Closed Won', CloseDate = Date.newInstance(2031, 1, 2), Amount = 20.25, Probability = 20, TotalOpportunityQuantity = 3.5),
    new Opportunity(Name = 'Agg Ty 3', AccountId = a.Id, StageName = 'Prospecting', CloseDate = Date.newInstance(2032, 7, 4), Amount = null, Probability = 30, TotalOpportunityQuantity = null)
};
AggregateResult r = [SELECT SUM(Amount), AVG(Amount), MIN(Amount), MAX(Amount), COUNT(Amount), SUM(Probability), SUM(TotalOpportunityQuantity), AVG(TotalOpportunityQuantity), MIN(CloseDate), MAX(CloseDate), MIN(Name), MAX(AccountId), MIN(CreatedDate), COUNT_DISTINCT(StageName), COUNT_DISTINCT(CloseDate) FROM Opportunity WHERE Name LIKE 'Agg Ty %'];
for (Integer i = 0; i < 15; i++) {
    Object v = r.get('expr' + i);
    String t = '';
    if (v instanceof Integer) t += 'I';
    if (v instanceof Long) t += 'L';
    if (v instanceof Double) t += 'D';
    if (v instanceof Decimal) t += 'M';
    if (v instanceof String) t += 'S';
    if (v instanceof Id) t += 'Id';
    if (v instanceof Date) t += 'Date';
    if (v instanceof Datetime) t += 'Datetime';
    String extra = '';
    if (v instanceof Decimal) extra = ' scale ' + ((Decimal) v).scale();
    System.debug('expr' + i + ' ' + t + ' ' + (i == 12 || i == 11 ? 'skip' : '' + v) + extra);
}
System.debug(r.get('expr8') == Date.newInstance(2031, 1, 2));
System.debug(r.get('expr9') == Date.newInstance(2032, 7, 4));
System.debug(r.get('expr12') instanceof Datetime);
System.debug(((Datetime) r.get('expr12')).year() >= 2026);
