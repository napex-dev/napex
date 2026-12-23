insert new List<Account>{
    new Account(Name = 'Agg Gb A', NumberOfEmployees = 10, AnnualRevenue = 100, Industry = 'Energy'),
    new Account(Name = 'Agg Gb B', NumberOfEmployees = 20, AnnualRevenue = 250, Industry = 'Energy'),
    new Account(Name = 'Agg Gb C', NumberOfEmployees = 40, AnnualRevenue = 50, Industry = 'Retail'),
    new Account(Name = 'Agg Gb D', NumberOfEmployees = 5, AnnualRevenue = 10, Industry = 'Retail'),
    new Account(Name = 'Agg Gb E', NumberOfEmployees = 7, AnnualRevenue = 30, Industry = 'Banking'),
    new Account(Name = 'Agg Gb F', NumberOfEmployees = null, AnnualRevenue = null, Industry = null),
    new Account(Name = 'Agg Gb G', NumberOfEmployees = 3, AnnualRevenue = 1, Industry = null)
};
System.debug('plain');
for (AggregateResult r : [SELECT Industry, COUNT(Id) c, SUM(NumberOfEmployees) s, MIN(AnnualRevenue) lo, MAX(AnnualRevenue) hi FROM Account WHERE Name LIKE 'Agg Gb %' GROUP BY Industry ORDER BY Industry]) {
    System.debug(r.get('Industry') + ' ' + r.get('c') + ' ' + r.get('s') + ' ' + r.get('lo') + ' ' + r.get('hi'));
}
System.debug('nulls last desc');
for (AggregateResult r : [SELECT Industry, COUNT(Id) c FROM Account WHERE Name LIKE 'Agg Gb %' GROUP BY Industry ORDER BY Industry DESC NULLS LAST]) {
    System.debug(r.get('Industry') + ' ' + r.get('c'));
}
System.debug('having');
for (AggregateResult r : [SELECT Industry, COUNT(Id) c, SUM(AnnualRevenue) rev FROM Account WHERE Name LIKE 'Agg Gb %' GROUP BY Industry HAVING COUNT(Id) > 1 ORDER BY Industry]) {
    System.debug(r.get('Industry') + ' ' + r.get('c') + ' ' + r.get('rev'));
}
System.debug('having and or');
for (AggregateResult r : [SELECT Industry, COUNT(Id) c, SUM(AnnualRevenue) rev FROM Account WHERE Name LIKE 'Agg Gb %' GROUP BY Industry HAVING SUM(AnnualRevenue) > 100 OR (COUNT(Id) = 1 AND Industry = 'Banking') ORDER BY Industry]) {
    System.debug(r.get('Industry') + ' ' + r.get('c') + ' ' + r.get('rev'));
}
System.debug('order by aggregate');
for (AggregateResult r : [SELECT Industry, SUM(NumberOfEmployees) s FROM Account WHERE Name LIKE 'Agg Gb %' AND Industry != null GROUP BY Industry ORDER BY SUM(NumberOfEmployees) DESC]) {
    System.debug(r.get('Industry') + ' ' + r.get('s'));
}
System.debug('order by count limit');
for (AggregateResult r : [SELECT Industry, COUNT(Id) c FROM Account WHERE Name LIKE 'Agg Gb %' AND Industry != null GROUP BY Industry ORDER BY COUNT(Id) DESC, Industry LIMIT 2]) {
    System.debug(r.get('Industry') + ' ' + r.get('c'));
}
System.debug('offset');
for (AggregateResult r : [SELECT Industry, COUNT(Id) c FROM Account WHERE Name LIKE 'Agg Gb %' AND Industry != null GROUP BY Industry ORDER BY Industry LIMIT 1 OFFSET 1]) {
    System.debug(r.get('Industry') + ' ' + r.get('c'));
}
System.debug('group by two fields');
for (AggregateResult r : [SELECT Industry, Name, COUNT(Id) c FROM Account WHERE Name IN ('Agg Gb A', 'Agg Gb C', 'Agg Gb F') GROUP BY Industry, Name ORDER BY Name]) {
    System.debug(r.get('Industry') + ' ' + r.get('Name') + ' ' + r.get('c'));
}
System.debug('group by only');
System.debug([SELECT Industry FROM Account WHERE Name LIKE 'Agg Gb %' AND Industry != null GROUP BY Industry].size());
