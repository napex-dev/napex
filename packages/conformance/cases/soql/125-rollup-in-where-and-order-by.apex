// A roll-up in WHERE (every operator class, blank, bind), in ORDER BY (ASC, DESC, NULLS) and in aggregates / GROUP BY (each dynamic, so one refusal does not end the script).
Sb_Parent__c a = new Sb_Parent__c(Name = 'rollup125-a');
Sb_Parent__c b = new Sb_Parent__c(Name = 'rollup125-b');
Sb_Parent__c c = new Sb_Parent__c(Name = 'rollup125-c');
Sb_Parent__c d = new Sb_Parent__c(Name = 'rollup125-d');
insert new List<Sb_Parent__c>{ a, b, c, d };
insert new List<Sb_Child__c>{
  new Sb_Child__c(Parent__c = a.Id, Amount__c = 5, When__c = Date.newInstance(2026, 1, 1), At__c = Datetime.newInstanceGmt(2026, 1, 1, 0, 0, 0), Kind__c = 'Open'),
  new Sb_Child__c(Parent__c = a.Id, Amount__c = 6, Kind__c = 'Open'),
  new Sb_Child__c(Parent__c = b.Id, Amount__c = 40, When__c = Date.newInstance(2026, 5, 1), At__c = Datetime.newInstanceGmt(2026, 5, 1, 0, 0, 0)),
  new Sb_Child__c(Parent__c = c.Id)
};
Set<Id> ids = new Map<Id, Sb_Parent__c>{ a.Id => a, b.Id => b, c.Id => c, d.Id => d }.keySet();
Decimal limit1 = 10;
Integer none = 0;
Date cutoff = Date.newInstance(2026, 3, 1);
Datetime cutoffAt = Datetime.newInstanceGmt(2026, 3, 1, 0, 0, 0);
System.debug('Total > 10 ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND Total__c > 10 ORDER BY Name]));
System.debug('Total > :limit1 ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND Total__c > :limit1 ORDER BY Name]));
System.debug('Total = 11 ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND Total__c = 11 ORDER BY Name]));
System.debug('Total = 0 ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND Total__c = 0 ORDER BY Name]));
System.debug('Total = null ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND Total__c = null ORDER BY Name]));
System.debug('Total != null ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND Total__c != null ORDER BY Name]));
System.debug('Children = :none ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND Children__c = :none ORDER BY Name]));
System.debug('Children >= 2 ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND Children__c >= 2 ORDER BY Name]));
System.debug('Total IN ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND Total__c IN (11, 40) ORDER BY Name]));
System.debug('MaxAmount < 10 ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND MaxAmount__c < 10 ORDER BY Name]));
System.debug('FirstWhen < cutoff ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND FirstWhen__c < :cutoff ORDER BY Name]));
System.debug('FirstWhen = null ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND FirstWhen__c = null ORDER BY Name]));
System.debug('LastAt > cutoffAt ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND LastAt__c > :cutoffAt ORDER BY Name]));
System.debug('OpenCount > 0 ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND OpenCount__c > 0 ORDER BY Name]));
System.debug('Total OR Open ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND (Total__c > 30 OR OpenCount__c = 2) ORDER BY Name]));
System.debug('dynamic ' + names(Database.query('SELECT Name FROM Sb_Parent__c WHERE Id IN :ids AND Total__c >= 11 ORDER BY Name')));
System.debug('ORDER BY Total ASC ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids ORDER BY Total__c ASC, Name]));
System.debug('ORDER BY Total DESC ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids ORDER BY Total__c DESC, Name]));
System.debug('ORDER BY MaxAmount ASC NULLS LAST ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids ORDER BY MaxAmount__c ASC NULLS LAST, Name]));
System.debug('ORDER BY FirstWhen DESC NULLS FIRST ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids ORDER BY FirstWhen__c DESC NULLS FIRST, Name]));
System.debug('ORDER BY Children DESC LIMIT 2 ' + names([SELECT Name FROM Sb_Parent__c WHERE Id IN :ids ORDER BY Children__c DESC, Name LIMIT 2]));
System.debug('ORDER BY Total, not selected ' + names([SELECT Id, Name FROM Sb_Parent__c WHERE Id IN :ids ORDER BY Total__c DESC NULLS LAST, Name]));
show('SUM', 'SELECT SUM(Total__c) s FROM Sb_Parent__c WHERE Id IN :ids');
show('MAX', 'SELECT MAX(MaxAmount__c) m FROM Sb_Parent__c WHERE Id IN :ids');
show('MIN of the count', 'SELECT MIN(Children__c) n FROM Sb_Parent__c WHERE Id IN :ids');
show('AVG', 'SELECT AVG(Total__c) v FROM Sb_Parent__c WHERE Id IN :ids');
show('COUNT(roll-up)', 'SELECT COUNT(Total__c) n, COUNT(Id) i FROM Sb_Parent__c WHERE Id IN :ids');
show('COUNT_DISTINCT', 'SELECT COUNT_DISTINCT(Total__c) n FROM Sb_Parent__c WHERE Id IN :ids');
show('MIN of a roll-up date', 'SELECT MIN(FirstWhen__c) d, MAX(LastAt__c) t FROM Sb_Parent__c WHERE Id IN :ids');
show('GROUP BY', 'SELECT Children__c n, COUNT(Id) c FROM Sb_Parent__c WHERE Id IN :ids GROUP BY Children__c ORDER BY Children__c');
show('GROUP BY through the lookup', 'SELECT Parent__r.Total__c t, COUNT(Id) c FROM Sb_Child__c WHERE Parent__c IN :ids GROUP BY Parent__r.Total__c');
show('HAVING', 'SELECT Name, SUM(Amount__c) s FROM Sb_Child__c WHERE Parent__c IN :ids GROUP BY Name HAVING SUM(Amount__c) > 5 ORDER BY Name');
show('child SUM', 'SELECT SUM(Amount__c) s FROM Sb_Child__c WHERE Parent__c IN :ids');
delete new List<Sb_Parent__c>{ a, b, c, d };

List<String> names(List<Sb_Parent__c> rows) {
  List<String> out = new List<String>();
  for (Sb_Parent__c r : rows) out.add(r.Name.substringAfter('-'));
  return out;
}

void show(String label, String soql) {
  try {
    List<SObject> rows = Database.query(soql);
    for (SObject r : rows) System.debug(label + ': ' + r.getPopulatedFieldsAsMap());
    System.debug(label + ' rows ' + rows.size());
  } catch (Exception e) {
    System.debug(label + ': ' + e.getTypeName() + ': ' + e.getMessage());
  }
}
