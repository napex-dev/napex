// Map<String, SObject>.putAll(List): whether the null key of a record without an Id is seen before keySet() or values(), by where the record came from.
Map<String, Account> m1 = new Map<String, Account>();
Account v = new Account(Name = 'Variable');
m1.putAll(new List<Account>{ v });
System.debug('variable ' + m1.size() + ' ' + m1.containsKey(null) + ' ' + m1.get(null)?.Name);
Map<String, Sb_Parent__c> m2 = new Map<String, Sb_Parent__c>();
List<Sb_Parent__c> l = new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'Custom') };
m2.putAll(l);
System.debug('custom list variable ' + m2.size() + ' ' + m2.containsKey(null) + ' ' + m2.get(null)?.Name);
Account removed = m1.remove(null);
System.debug('remove(null) ' + removed?.Name + ' ' + m1.size() + ' ' + m1.containsKey(null));
Map<String, SObject> m3 = new Map<String, SObject>();
m3.put('x', v);
m3.putAll(new List<SObject>{ new Account(Name = 'First') });
m3.putAll(new List<SObject>{ new Account(Name = 'Second') });
System.debug('two calls ' + m3.size() + ' ' + m3.containsKey(null) + ' ' + m3.get(null)?.get('Name') + ' values ' + m3.values().size());
