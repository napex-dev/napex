// A child subquery may name its relationship with the parent object in front: FROM Account.Contacts, FROM Sb_Parent__c.Children__r.
Account a = new Account(Name = 'Acme');
insert a;
insert new List<Contact>{ new Contact(LastName = 'Lovelace', AccountId = a.Id), new Contact(LastName = 'Babbage', AccountId = a.Id) };
Account q = [SELECT Name, (SELECT LastName FROM Account.Contacts ORDER BY LastName) FROM Account];
System.debug(q.Contacts.size());
System.debug(q.Contacts[0].LastName);
List<Account> dyn = Database.query('SELECT Id, (SELECT LastName FROM Account.Contacts) FROM Account WHERE Id = \'' + a.Id + '\'');
System.debug('dynamic ' + dyn[0].Contacts.size());
Sb_Parent__c p = new Sb_Parent__c(Name = 'P');
insert p;
insert new Sb_Child__c(Parent__c = p.Id);
Sb_Parent__c qp = [SELECT Id, (SELECT Id FROM Sb_Parent__c.Children__r) FROM Sb_Parent__c];
System.debug('custom ' + qp.Children__r.size());
try {
    List<Account> bad = Database.query('SELECT Id, (SELECT LastName FROM Contact.Contacts) FROM Account');
    System.debug('wrong parent ' + bad);
} catch (Exception e) { System.debug('wrong parent: ' + e.getTypeName() + ': ' + e.getMessage()); }
