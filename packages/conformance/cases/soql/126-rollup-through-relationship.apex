// A parent's roll-up read from the child through the lookup: select, WHERE, ORDER BY, and from a parent with no children of the shape asked.
Sb_Parent__c a = new Sb_Parent__c(Name = 'rollup126-a');
Sb_Parent__c b = new Sb_Parent__c(Name = 'rollup126-b');
insert new List<Sb_Parent__c>{ a, b };
Sb_Child__c a1 = new Sb_Child__c(Parent__c = a.Id, Amount__c = 12.5, Kind__c = 'Open', When__c = Date.newInstance(2026, 4, 1));
Sb_Child__c a2 = new Sb_Child__c(Parent__c = a.Id, Amount__c = 2, Kind__c = 'Closed');
Sb_Child__c b1 = new Sb_Child__c(Parent__c = b.Id);
insert new List<Sb_Child__c>{ a1, a2, b1 };
Set<Id> ids = new Set<Id>{ a1.Id, a2.Id, b1.Id };
for (Sb_Child__c c : [
  SELECT Name, Parent__r.Name, Parent__r.Children__c, Parent__r.Total__c, Parent__r.MaxAmount__c, Parent__r.FirstWhen__c, Parent__r.OpenCount__c, Parent__r.Shape__c
  FROM Sb_Child__c
  WHERE Id IN :ids
  ORDER BY Name
]) {
  System.debug(c.Parent__r.Name + ' ' + c.Parent__r.Children__c + ' ' + c.Parent__r.Total__c + ' ' + c.Parent__r.MaxAmount__c + ' ' + c.Parent__r.FirstWhen__c + ' ' + c.Parent__r.OpenCount__c + ' ' + c.Parent__r.Shape__c);
}
System.debug('where ' + [SELECT COUNT() FROM Sb_Child__c WHERE Id IN :ids AND Parent__r.Total__c > 10]);
System.debug('where null ' + [SELECT COUNT() FROM Sb_Child__c WHERE Id IN :ids AND Parent__r.Total__c = null]);
System.debug('where zero ' + [SELECT COUNT() FROM Sb_Child__c WHERE Id IN :ids AND Parent__r.Children__c = 1]);
List<Sb_Child__c> ordered = [SELECT Id, Parent__r.Name FROM Sb_Child__c WHERE Id IN :ids ORDER BY Parent__r.Total__c DESC NULLS LAST, Id];
for (Sb_Child__c c : ordered) System.debug('ordered ' + c.Parent__r.Name);
// The formula on the child that reads the parent still works beside it.
System.debug([SELECT Doubled__c, Parent__r.Total__c FROM Sb_Child__c WHERE Id = :a1.Id]);
// A parent's child subquery next to its roll-up.
Sb_Parent__c withKids = [SELECT Total__c, Children__c, (SELECT Amount__c FROM Children__r ORDER BY Amount__c) FROM Sb_Parent__c WHERE Id = :a.Id];
System.debug(withKids.Total__c + ' ' + withKids.Children__c + ' ' + withKids.Children__r.size());
delete new List<Sb_Parent__c>{ a, b };
