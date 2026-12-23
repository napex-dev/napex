Account a1 = new Account(Name = 'Agg Pg One', Industry = 'Energy');
Account a2 = new Account(Name = 'Agg Pg Two', Industry = 'Retail');
insert new List<Account>{ a1, a2 };
insert new List<Opportunity>{
    new Opportunity(Name = 'Agg Pg 1', AccountId = a1.Id, StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 3, 15), Amount = 100),
    new Opportunity(Name = 'Agg Pg 2', AccountId = a1.Id, StageName = 'Closed Won', CloseDate = Date.newInstance(2031, 1, 2), Amount = 250),
    new Opportunity(Name = 'Agg Pg 3', AccountId = a2.Id, StageName = 'Prospecting', CloseDate = Date.newInstance(2032, 7, 4), Amount = 5),
    new Opportunity(Name = 'Agg Pg 4', StageName = 'Prospecting', CloseDate = Date.newInstance(2032, 8, 4), Amount = 7)
};
System.debug('group by parent name');
for (AggregateResult r : [SELECT Account.Name an, COUNT(Id) c, SUM(Amount) s FROM Opportunity WHERE Name LIKE 'Agg Pg %' GROUP BY Account.Name ORDER BY Account.Name]) {
    System.debug(r.get('an') + ' ' + r.get('c') + ' ' + r.get('s'));
}
System.debug('group by parent without alias');
for (AggregateResult r : [SELECT Account.Industry, MAX(CloseDate) d FROM Opportunity WHERE Name LIKE 'Agg Pg %' AND AccountId != null GROUP BY Account.Industry ORDER BY Account.Industry]) {
    System.debug(r.get('Industry') + ' ' + r.get('d'));
}
System.debug('populated map keys');
AggregateResult p = [SELECT Account.Name, COUNT(Id) FROM Opportunity WHERE Name = 'Agg Pg 3' GROUP BY Account.Name];
System.debug(new List<String>(p.getPopulatedFieldsAsMap().keySet()));
System.debug(p);
System.debug('aggregate over parent field');
AggregateResult q = [SELECT MAX(Account.Name) m, COUNT(Account.Name) c FROM Opportunity WHERE Name LIKE 'Agg Pg %'];
System.debug(q);
System.debug('group by lookup id');
for (AggregateResult r : [SELECT AccountId, COUNT(Id) c FROM Opportunity WHERE Name LIKE 'Agg Pg %' AND AccountId = :a1.Id GROUP BY AccountId]) {
    System.debug((Id) r.get('AccountId') == a1.Id);
    System.debug(r.get('AccountId') instanceof Id);
    System.debug(r.get('c'));
}
System.debug('group by date field');
for (AggregateResult r : [SELECT CloseDate, COUNT(Id) c FROM Opportunity WHERE Name LIKE 'Agg Pg %' GROUP BY CloseDate ORDER BY CloseDate DESC]) {
    Object d = r.get('CloseDate');
    System.debug((d instanceof Date) + ' ' + d + ' ' + r.get('c'));
}
