Map<String, Sb_Setting__mdt> m = new Map<String, Sb_Setting__mdt>{
  'one' => new Sb_Setting__mdt(DeveloperName = 'One', Count__c = 1),
  'two' => new Sb_Setting__mdt(DeveloperName = 'Two', Count__c = 2)
};
Map<String, Sb_Setting__mdt> copy = m.deepClone();
System.debug(copy.size());
System.debug(copy.keySet());
System.debug(copy.get('one').Count__c);
copy.get('one').Count__c = 9;
System.debug(m.get('one').Count__c);
System.debug(copy.get('one') === m.get('one'));
Map<Id, Account> byId = new Map<Id, Account>();
Account a = new Account(Name = 'q');
insert a;
byId.put(a.Id, a);
Map<Id, Account> byIdCopy = byId.deepClone();
System.debug(byIdCopy.containsKey(a.Id));
System.debug(byIdCopy.get(a.Id).Id);
