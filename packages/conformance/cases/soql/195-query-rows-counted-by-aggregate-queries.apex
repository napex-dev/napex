// What Limits.getQueryRows counts for aggregate queries (dlrs asserts the children rolled up plus the parents read).
Sb_Parent__c p1 = new Sb_Parent__c(Name = 'qr1');
Sb_Parent__c p2 = new Sb_Parent__c(Name = 'qr2');
insert new List<Sb_Parent__c>{ p1, p2 };
List<Sb_Child__c> kids = new List<Sb_Child__c>();
for (Integer i = 0; i < 4; i++) kids.add(new Sb_Child__c(Parent__c = p1.Id, Amount__c = i + 1, Kind__c = 'k' + Math.mod(i, 2)));
kids.add(new Sb_Child__c(Parent__c = p2.Id, Amount__c = 10, Kind__c = 'k0'));
insert kids;
Set<Id> parents = new Set<Id>{ p1.Id, p2.Id };

Integer before = Limits.getQueryRows();
List<AggregateResult> r1 = [SELECT Parent__c, SUM(Amount__c) s FROM Sb_Child__c WHERE Parent__c IN :parents GROUP BY Parent__c];
System.debug('group by parent: groups ' + r1.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<AggregateResult> r2 = [SELECT SUM(Amount__c) s FROM Sb_Child__c WHERE Parent__c IN :parents];
System.debug('no group by: groups ' + r2.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<AggregateResult> r3 = [SELECT Parent__c, Kind__c, COUNT(Id) c FROM Sb_Child__c WHERE Parent__c IN :parents GROUP BY Parent__c, Kind__c];
System.debug('group by two: groups ' + r3.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
Integer n = [SELECT COUNT() FROM Sb_Child__c WHERE Parent__c IN :parents];
System.debug('count(): ' + n + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<AggregateResult> r4 = [SELECT COUNT(Id) c FROM Sb_Child__c WHERE Parent__c IN :parents];
System.debug('count(Id): groups ' + r4.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<AggregateResult> r5 = [SELECT Parent__c, SUM(Amount__c) s FROM Sb_Child__c WHERE Parent__c IN :parents GROUP BY Parent__c HAVING SUM(Amount__c) > 5];
System.debug('having: groups ' + r5.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<AggregateResult> r6 = Database.query('SELECT Parent__c, MAX(Amount__c) m FROM Sb_Child__c WHERE Parent__c IN :parents GROUP BY Parent__c');
System.debug('dynamic: groups ' + r6.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<AggregateResult> m1 = [SELECT Parent__c, COUNT(Id) c, SUM(Amount__c) s FROM Sb_Child__c WHERE Parent__c IN :parents GROUP BY Parent__c];
System.debug('count and sum: groups ' + m1.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<AggregateResult> m2 = [SELECT Parent__c, MIN(Amount__c) lo, AVG(Amount__c) av FROM Sb_Child__c WHERE Parent__c IN :parents GROUP BY Parent__c];
System.debug('min and avg: groups ' + m2.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<AggregateResult> m3 = [SELECT Parent__c, COUNT_DISTINCT(Kind__c) d FROM Sb_Child__c WHERE Parent__c IN :parents GROUP BY Parent__c];
System.debug('count distinct: groups ' + m3.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<AggregateResult> m4 = [SELECT Parent__c FROM Sb_Child__c WHERE Parent__c IN :parents GROUP BY Parent__c];
System.debug('group by only: groups ' + m4.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<AggregateResult> m5 = [SELECT Parent__c, COUNT(Amount__c) c FROM Sb_Child__c WHERE Parent__c IN :parents GROUP BY Parent__c];
System.debug('count field: groups ' + m5.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<AggregateResult> m6 = [SELECT SUM(Amount__c) s FROM Sb_Child__c WHERE Parent__c = :p1.Id];
System.debug('sum one parent: groups ' + m6.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<AggregateResult> m7 = [SELECT SUM(Amount__c) s FROM Sb_Child__c WHERE Parent__c = null];
System.debug('sum nothing: groups ' + m7.size() + ' rows counted ' + (Limits.getQueryRows() - before));

before = Limits.getQueryRows();
List<Sb_Child__c> plain = [SELECT Id FROM Sb_Child__c WHERE Parent__c IN :parents];
System.debug('plain: rows ' + plain.size() + ' counted ' + (Limits.getQueryRows() - before));
