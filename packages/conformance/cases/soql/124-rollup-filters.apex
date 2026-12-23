// Filtered roll-ups: equals on text (case, blank), greaterThan on a number (the boundary, blank).
Sb_Parent__c p = new Sb_Parent__c(Name = 'rollup124');
insert p;
insert new List<Sb_Child__c>{
  new Sb_Child__c(Parent__c = p.Id, Kind__c = 'Open', Amount__c = 10),
  new Sb_Child__c(Parent__c = p.Id, Kind__c = 'open', Amount__c = 10.01),
  new Sb_Child__c(Parent__c = p.Id, Kind__c = 'OPEN', Amount__c = 100),
  new Sb_Child__c(Parent__c = p.Id, Kind__c = 'Opened', Amount__c = 3),
  new Sb_Child__c(Parent__c = p.Id, Kind__c = ' Open', Amount__c = 1),
  new Sb_Child__c(Parent__c = p.Id, Kind__c = null, Amount__c = null),
  new Sb_Child__c(Parent__c = p.Id, Kind__c = 'Closed', Amount__c = 0)
};
Sb_Parent__c q = [SELECT Children__c, Total__c, OpenCount__c, BigCount__c, OpenTotal__c FROM Sb_Parent__c WHERE Id = :p.Id];
System.debug('Children ' + q.Children__c);
System.debug('Total ' + q.Total__c);
System.debug('OpenCount ' + q.OpenCount__c);
System.debug('BigCount ' + q.BigCount__c);
System.debug('OpenTotal ' + q.OpenTotal__c);
// A filter that matches nothing: the filtered COUNT and SUM of an empty set.
Sb_Parent__c p2 = new Sb_Parent__c(Name = 'rollup124b');
insert p2;
insert new Sb_Child__c(Parent__c = p2.Id, Kind__c = 'Closed', Amount__c = 2);
Sb_Parent__c q2 = [SELECT Children__c, Total__c, OpenCount__c, BigCount__c, OpenTotal__c FROM Sb_Parent__c WHERE Id = :p2.Id];
System.debug('no match ' + q2);
delete new List<Sb_Parent__c>{ p, p2 };
