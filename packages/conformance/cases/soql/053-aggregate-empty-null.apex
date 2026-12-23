System.debug('no rows, no group by');
List<AggregateResult> a = [SELECT COUNT(Id) c, COUNT(Industry) ci, SUM(NumberOfEmployees) s, AVG(NumberOfEmployees) v, MIN(NumberOfEmployees) lo, MAX(Name) hi, COUNT_DISTINCT(Industry) d FROM Account WHERE Name = 'Agg Em nothing'];
System.debug(a.size());
System.debug(a[0]);
System.debug(a[0].get('c') instanceof Integer);
System.debug('no rows, group by');
List<AggregateResult> b = [SELECT Industry, COUNT(Id) c FROM Account WHERE Name = 'Agg Em nothing' GROUP BY Industry];
System.debug(b.size());
System.debug('all values null');
insert new List<Account>{ new Account(Name = 'Agg Em A'), new Account(Name = 'Agg Em B') };
AggregateResult c = [SELECT COUNT(Id) n, COUNT(NumberOfEmployees) cn, SUM(NumberOfEmployees) s, AVG(AnnualRevenue) v, MIN(NumberOfEmployees) lo, MAX(AnnualRevenue) hi, MIN(Site) mi, COUNT_DISTINCT(Industry) d FROM Account WHERE Name LIKE 'Agg Em %'];
System.debug(c);
System.debug(c.getPopulatedFieldsAsMap().size());
System.debug(c.getPopulatedFieldsAsMap().containsKey('s'));
System.debug(c.get('s') == null);
System.debug('single row, assigned directly');
AggregateResult d = [SELECT COUNT(Id) FROM Account WHERE Name LIKE 'Agg Em %'];
System.debug(d.get('expr0'));
System.debug('single row assignment from empty group by');
try {
    AggregateResult e = [SELECT Industry, COUNT(Id) FROM Account WHERE Name = 'Agg Em nothing' GROUP BY Industry];
} catch (Exception ex) {
    System.debug(ex.getTypeName() + ' / ' + ex.getMessage());
}
System.debug('having removes all');
System.debug([SELECT Industry, COUNT(Id) FROM Account WHERE Name LIKE 'Agg Em %' GROUP BY Industry HAVING COUNT(Id) > 5].size());
