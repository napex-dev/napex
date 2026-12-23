// The shape of an NPSP test builder: withAccount(String), withAccount(Account) and withAccount(Id), called with the AccountId of a contact.
class Sb_Builder {
    public String which = '';
    public Sb_Builder withAccount(String name) { which += 'String;'; return this; }
    public Sb_Builder withAccount(Account acc) { which += 'Account;'; return this; }
    public Sb_Builder withAccount(Id accId) { which += 'Id;'; return this; }
    public Contact contact(Id id) { return [SELECT AccountId FROM Contact WHERE Id = :id]; }
}
Account a = new Account(Name = 'Sb Builder');
insert a;
Contact c = new Contact(LastName = 'Sb Builder', AccountId = a.Id);
insert c;
Contact read = [SELECT AccountId FROM Contact WHERE Id = :c.Id];
Id plain = a.Id;
System.debug('field of a queried record: ' + new Sb_Builder().withAccount(read.AccountId).which);
System.debug('field of a new record: ' + new Sb_Builder().withAccount(c.AccountId).which);
System.debug('Id field: ' + new Sb_Builder().withAccount(a.Id).which);
System.debug('Id variable: ' + new Sb_Builder().withAccount(plain).which);
System.debug('method result: ' + new Sb_Builder().withAccount(new Sb_Builder().contact(c.Id).AccountId).which);
System.debug('string: ' + new Sb_Builder().withAccount('x').which);
System.debug('account: ' + new Sb_Builder().withAccount(a).which);
System.debug('null Id: ' + new Sb_Builder().withAccount((Id) null).which);
