// Values after children are inserted, each summary operation, null child values left out, one DML for several rows.
Sb_Parent__c p = new Sb_Parent__c(Name = 'rollup121');
insert p;
insert new List<Sb_Child__c>{
  new Sb_Child__c(Parent__c = p.Id, Amount__c = 4.5, When__c = Date.newInstance(2026, 3, 5), At__c = Datetime.newInstanceGmt(2026, 3, 5, 10, 0, 0), Kind__c = 'Open'),
  new Sb_Child__c(Parent__c = p.Id, Amount__c = 20, When__c = Date.newInstance(2026, 1, 20), At__c = Datetime.newInstanceGmt(2026, 3, 5, 23, 59, 59), Kind__c = 'Closed'),
  new Sb_Child__c(Parent__c = p.Id, Amount__c = 10, When__c = Date.newInstance(2026, 7, 1), At__c = Datetime.newInstanceGmt(2025, 12, 31, 0, 0, 1), Kind__c = 'Open'),
  new Sb_Child__c(Parent__c = p.Id)
};
Sb_Parent__c q = [
  SELECT Children__c, Total__c, MaxAmount__c, MinAmount__c, FirstWhen__c, LastAt__c, OpenCount__c, BigCount__c, OpenTotal__c
  FROM Sb_Parent__c
  WHERE Id = :p.Id
];
System.debug('Children ' + q.Children__c);
System.debug('Total ' + q.Total__c);
System.debug('MaxAmount ' + q.MaxAmount__c);
System.debug('MinAmount ' + q.MinAmount__c);
System.debug('FirstWhen ' + q.FirstWhen__c);
System.debug('LastAt ' + q.LastAt__c);
System.debug('OpenCount ' + q.OpenCount__c);
System.debug('BigCount ' + q.BigCount__c);
System.debug('OpenTotal ' + q.OpenTotal__c);
System.debug(q);
// A parent whose only children hold nothing in the summarized fields.
Sb_Parent__c p2 = new Sb_Parent__c(Name = 'rollup121b');
insert p2;
insert new Sb_Child__c(Parent__c = p2.Id);
Sb_Parent__c q2 = [SELECT Children__c, Total__c, MaxAmount__c, MinAmount__c, FirstWhen__c, LastAt__c, OpenCount__c FROM Sb_Parent__c WHERE Id = :p2.Id];
System.debug('blank children ' + q2.Children__c + ' ' + q2.Total__c + ' ' + q2.MaxAmount__c + ' ' + q2.MinAmount__c + ' ' + q2.FirstWhen__c + ' ' + q2.LastAt__c + ' ' + q2.OpenCount__c);
delete new List<Sb_Parent__c>{ p, p2 };
