// new Map<Id, X>(List) beyond cases 035-037: SObject-typed maps over typed lists, a query result, and values that are not copies.
Account a1 = new Account(Name = 'Mik One');
Account a2 = new Account(Name = 'Mik Two');
insert new List<Account>{ a1, a2 };
try {
    Map<Id, SObject> m = new Map<Id, SObject>(new List<Account>{ a1, a2 });
    System.debug('sobject from accounts ' + m.size() + ' ' + m.get(a1.Id).get('Name'));
} catch (Exception e) { System.debug('Map<Id,SObject>(List<Account>): ' + e.getTypeName() + ': ' + e.getMessage()); }
Map<Id, SObject> viaQuery = new Map<Id, SObject>([SELECT Id, Name FROM Account WHERE Name LIKE 'Mik %']);
System.debug('query ' + viaQuery.size());
Map<String, SObject> strQuery = new Map<String, SObject>([SELECT Id, Name FROM Account WHERE Name LIKE 'Mik %']);
System.debug('string key from query ' + strQuery.size() + ' ' + strQuery.get(String.valueOf(a2.Id))?.get('Name'));
Map<Id, Account> m2 = new Map<Id, Account>(new List<Account>{ a1 });
m2.get(a1.Id).Name = 'Mik Changed';
System.debug('same instance as the list ' + a1.Name);
Map<Id, Account> m3 = new Map<Id, Account>(new List<Account>{ a1, a2 });
System.debug('keyset type ' + m3.keySet().size() + ' ' + (m3.keySet().contains(a1.Id)));
Set<Id> ids = m3.keySet();
ids.remove(a1.Id);
System.debug('keySet is a live view? map size ' + m3.size());
delete new List<Account>{ a1, a2 };
