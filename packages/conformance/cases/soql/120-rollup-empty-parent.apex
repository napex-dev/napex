// A roll-up over no children: COUNT and SUM read 0, MIN and MAX read null? Pinned per summary operation.
Sb_Parent__c p = new Sb_Parent__c(Name = 'rollup120');
insert p;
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
System.debug('Children == 0 ' + (q.Children__c == 0));
System.debug('Total == 0 ' + (q.Total__c == 0));
System.debug('Total == null ' + (q.Total__c == null));
System.debug('MaxAmount == null ' + (q.MaxAmount__c == null));
System.debug(q);
delete p;
