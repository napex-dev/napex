Account a1 = new Account(Name = 'a1');
Account a2 = new Account(Name = 'a2');
insert new List<Account>{ a1, a2 };
Map<Id, Account> m = new Map<Id, Account>(new List<Account>{ a1, a2 });
System.debug(m.size());
System.debug(m.get(a1.Id).Name);
System.debug(m.containsKey(a2.Id));
System.debug(m.keySet().size());
Map<Id, Account> q = new Map<Id, Account>([SELECT Id, Name FROM Account WHERE Id IN :m.keySet()]);
System.debug(q.size());
System.debug(q.get(a2.Id).Name);
Map<Id, Account> empty = new Map<Id, Account>(new List<Account>());
System.debug(empty.size());
try {
    List<Account> nothing = null;
    Map<Id, Account> viaNullList = new Map<Id, Account>(nothing);
    System.debug(viaNullList.size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
Account dup = new Account(Id = a1.Id, Name = 'dup');
try {
    Map<Id, Account> d = new Map<Id, Account>(new List<Account>{ a1, dup });
    System.debug(d.size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
Map<Id, Account> copy = new Map<Id, Account>(new List<Account>{ a1 });
Map<Id, Account> m2 = new Map<Id, Account>(copy.values());
System.debug(m2.size());
