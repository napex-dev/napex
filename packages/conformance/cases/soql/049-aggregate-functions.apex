List<Account> accs = new List<Account>{
    new Account(Name = 'Agg Fn A', NumberOfEmployees = 10, AnnualRevenue = 100, Industry = 'Energy'),
    new Account(Name = 'Agg Fn B', NumberOfEmployees = 20, AnnualRevenue = 250, Industry = 'Energy'),
    new Account(Name = 'Agg Fn C', NumberOfEmployees = 40, AnnualRevenue = 50, Industry = 'Retail'),
    new Account(Name = 'Agg Fn D', NumberOfEmployees = null, AnnualRevenue = null, Industry = null)
};
insert accs;
List<Object> probes = new List<Object>{ 5, 5L, 1.5, (Decimal) 1.5 };
for (Object p : probes) {
    String t = '';
    if (p instanceof Integer) t += 'I';
    if (p instanceof Long) t += 'L';
    if (p instanceof Double) t += 'D';
    if (p instanceof Decimal) t += 'M';
    System.debug('probe ' + p + ' ' + t);
}
List<AggregateResult> rows = [SELECT COUNT(Id), COUNT(NumberOfEmployees), COUNT(Industry), COUNT_DISTINCT(Industry), SUM(NumberOfEmployees), SUM(AnnualRevenue), AVG(NumberOfEmployees), AVG(AnnualRevenue), MIN(NumberOfEmployees), MAX(AnnualRevenue), MIN(Name), MAX(Name) FROM Account WHERE Name LIKE 'Agg Fn %'];
System.debug('rows ' + rows.size());
AggregateResult r = rows[0];
for (Integer i = 0; i < 12; i++) {
    Object v = r.get('expr' + i);
    String t = '';
    if (v instanceof Integer) t += 'I';
    if (v instanceof Long) t += 'L';
    if (v instanceof Double) t += 'D';
    if (v instanceof Decimal) t += 'M';
    if (v instanceof String) t += 'S';
    System.debug('expr' + i + ' ' + t + ' ' + v);
}
System.debug(String.valueOf(r.getSObjectType()));
System.debug(rows);
