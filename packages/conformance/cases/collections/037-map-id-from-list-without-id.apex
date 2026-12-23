try {
    Map<Id, Account> m = new Map<Id, Account>(new List<Account>{ new Account(Name = 'noid') });
    System.debug(m.size());
    System.debug(m.keySet());
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
try {
    Map<Id, SObject> m = new Map<Id, SObject>(new List<SObject>{ new Contact(LastName = 'x') });
    System.debug(m.size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
try {
    Account a = new Account(Name = 'ok');
    insert a;
    Map<Id, Account> m = new Map<Id, Account>(new List<Account>{ a, new Account(Name = 'noid') });
    System.debug(m.size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
try {
    Map<Id, Account> m = new Map<Id, Account>(new List<Account>{ null });
    System.debug(m.size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
