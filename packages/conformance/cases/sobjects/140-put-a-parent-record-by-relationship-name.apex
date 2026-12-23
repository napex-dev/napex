Account a = new Account(Name = 'Sb Parent');
insert a;
Opportunity o = new Opportunity(Name = 'Sb Put', StageName = 'Prospecting', CloseDate = Date.newInstance(2026, 1, 2));
o.put('Account', a);
System.debug('1 ' + o.Account.Name + ' ' + o.AccountId);
o.put('Account', new Account(Name = 'Sb Unsaved'));
System.debug('2 ' + o.Account.Name + ' ' + o.AccountId);
o.put('Account', null);
System.debug('3 ' + o.Account + ' ' + o.AccountId);
try {
    o.put('Account', 'text');
} catch (Exception e) {
    System.debug('4 ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    o.put('Account', new Contact(LastName = 'x'));
} catch (Exception e) {
    System.debug('5 ' + e.getTypeName() + ': ' + e.getMessage());
}
System.debug('6 ' + o.get('Account'));
