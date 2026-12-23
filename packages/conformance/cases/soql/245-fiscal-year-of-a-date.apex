// FISCAL_YEAR of a Date field: selected, grouped, rolled up, filtered and ordered, in an org whose fiscal year starts in January.
Account acc = new Account(Name = 'Sb_fy acc');
insert acc;
insert new List<Opportunity>{
    new Opportunity(Name = 'Sb_fy 1', StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 1, 1), Amount = 7, AccountId = acc.Id),
    new Opportunity(Name = 'Sb_fy 2', StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 12, 31), Amount = 9, AccountId = acc.Id),
    new Opportunity(Name = 'Sb_fy 3', StageName = 'Prospecting', CloseDate = Date.newInstance(2033, 6, 1), Amount = 11, AccountId = acc.Id)
};
for (AggregateResult r : [SELECT FISCAL_YEAR(CloseDate) y, SUM(Amount) t FROM Opportunity WHERE AccountId = :acc.Id GROUP BY FISCAL_YEAR(CloseDate) ORDER BY FISCAL_YEAR(CloseDate) DESC]) {
    System.debug(r.get('y') + ' ' + r.get('t') + ' ' + (r.get('y') instanceof Integer));
}
System.debug([SELECT COUNT() FROM Opportunity WHERE AccountId = :acc.Id AND FISCAL_YEAR(CloseDate) = 2031]);
for (String q : new List<String>{
    'SELECT AccountId, Fiscal_Year(CloseDate) CalendarYr, SUM(Amount) t FROM Opportunity WHERE AccountId = \'' + acc.Id + '\' GROUP BY ROLLUP (AccountId, Fiscal_Year(CloseDate))',
    'SELECT AccountId, SUM(Amount) FROM Opportunity WHERE AccountId = \'' + acc.Id + '\' GROUP BY ROLLUP (AccountId, Fiscal_Year(CloseDate))',
    'SELECT Fiscal_Year(Account.CreatedDate) y, COUNT(Id) n FROM Opportunity WHERE AccountId = \'' + acc.Id + '\' GROUP BY Fiscal_Year(Account.CreatedDate)',
    'SELECT Fiscal_Year(CloseDate) FROM Opportunity WHERE AccountId = \'' + acc.Id + '\' GROUP BY Fiscal_Year(CloseDate) ORDER BY Fiscal_Year(CloseDate)'
}) {
    try {
        // Without ORDER BY the order of the groups is not defined.
        List<String> rows = new List<String>();
        for (SObject r : Database.query(q)) rows.add(String.valueOf(r).replace(acc.Id, 'ID'));
        rows.sort();
        for (String row : rows) System.debug(row);
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
