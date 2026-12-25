// What SUM and AVG of decimal fields give: the digits, the scale and the HAVING test, over values a double adds or divides inexactly.
List<Sb_NpspVal__c> rows = new List<Sb_NpspVal__c>();
Map<String, List<Decimal>> groups = new Map<String, List<Decimal>>{
    'spot' => new List<Decimal>{ 100.000001, 17.005899 },
    'tenths' => new List<Decimal>{ 0.1, 0.2 },
    'ones' => new List<Decimal>{ 1.1, 1.1, 1.1 },
    'cancel' => new List<Decimal>{ 0.3, -0.1, -0.2 },
    'thirds' => new List<Decimal>{ 1, 1, 2 },
    'long' => new List<Decimal>{ 999.999999, 999.999999, 999.999999 },
    'small' => new List<Decimal>{ 0.000001, 0.000002 }
};
for (String key : groups.keySet()) {
    for (Decimal d : groups.get(key)) rows.add(new Sb_NpspVal__c(Name = 'Sbagg ' + key, Pct__c = d));
}
insert rows;
for (String key : new List<String>{ 'spot', 'tenths', 'ones', 'cancel', 'thirds', 'long', 'small' }) {
    String name = 'Sbagg ' + key;
    AggregateResult r = [SELECT SUM(Pct__c) s, AVG(Pct__c) a, MIN(Pct__c) lo FROM Sb_NpspVal__c WHERE Name = :name];
    Decimal s = (Decimal) r.get('s');
    Decimal a = (Decimal) r.get('a');
    System.debug(key + ' sum ' + s + ' scale ' + s.scale() + ' avg ' + a + ' scale ' + a.scale() + ' min ' + r.get('lo'));
}
for (AggregateResult r : [SELECT Name n, SUM(Pct__c) s FROM Sb_NpspVal__c WHERE Name LIKE 'Sbagg %' GROUP BY Name HAVING SUM(Pct__c) = 0.3 ORDER BY Name]) System.debug('having sum = 0.3 ' + r.get('n'));
for (AggregateResult r : [SELECT Name n, AVG(Pct__c) a FROM Sb_NpspVal__c WHERE Name LIKE 'Sbagg %' GROUP BY Name HAVING AVG(Pct__c) = 1.1 ORDER BY Name]) System.debug('having avg = 1.1 ' + r.get('n'));
for (AggregateResult r : [SELECT Name n FROM Sb_NpspVal__c WHERE Name LIKE 'Sbagg %' GROUP BY Name HAVING AVG(Pct__c) = 0.15 ORDER BY Name]) System.debug('having avg = 0.15 ' + r.get('n'));
AggregateResult all = [SELECT SUM(Pct__c) s, AVG(Pct__c) a FROM Sb_NpspVal__c WHERE Name LIKE 'Sbagg %' AND Name != 'Sbagg long'];
System.debug('all sum ' + all.get('s') + ' avg ' + all.get('a'));
Sb_NpspVal__c big = new Sb_NpspVal__c(Name = 'Sbbig', Pct__c = 100.0 / 3, Num__c = 100.0 / 3);
insert new List<Sb_NpspVal__c>{ big, new Sb_NpspVal__c(Name = 'Sbbig', Pct__c = 100.0 / 3, Num__c = 100.0 / 3), new Sb_NpspVal__c(Name = 'Sbbig', Pct__c = 100.0 / 3, Num__c = 100.0 / 3) };
AggregateResult t = [SELECT SUM(Pct__c) s, AVG(Pct__c) a, SUM(Num__c) n, AVG(Num__c) na, MAX(Pct__c) m FROM Sb_NpspVal__c WHERE Name = 'Sbbig'];
System.debug('thirds of a hundred ' + t.get('s') + ' ' + t.get('a') + ' ' + t.get('n') + ' ' + t.get('na') + ' ' + t.get('m'));
List<Opportunity> opps = new List<Opportunity>();
for (Decimal d : new List<Decimal>{ 9999999999999999.0, 9999999999999999.0 }) opps.add(new Opportunity(Name = 'Sbagg huge', StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 1, 1), Amount = d));
for (Decimal d : new List<Decimal>{ 0.1, 0.2 }) opps.add(new Opportunity(Name = 'Sbagg money', StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 1, 1), Amount = d));
insert opps;
for (AggregateResult r : [SELECT Name n, SUM(Amount) s, AVG(Amount) a FROM Opportunity WHERE Name LIKE 'Sbagg %' GROUP BY Name ORDER BY Name]) System.debug(r.get('n') + ' ' + r.get('s') + ' ' + r.get('a') + ' ' + ((Decimal) r.get('s')).scale());
