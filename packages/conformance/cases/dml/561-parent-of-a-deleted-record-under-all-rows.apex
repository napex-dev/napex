// A parent's fields read through a lookup to a deleted record, under ALL ROWS and without it: history rows, a contact deleted with its account, a merged account's history, an opportunity, a custom lookup.
Account gone = new Account(Name = 'sbs88d gone');
Account master = new Account(Name = 'sbs88d master');
Account loser = new Account(Name = 'sbs88d loser');
insert new List<Account>{ gone, master, loser };
insert new Contact(LastName = 'sbs88d contact', AccountId = gone.Id);
Sb_Hist__c parent = new Sb_Hist__c(Name = 'sbs88d parent');
insert parent;
insert new Sb_Hist__c(Name = 'sbs88d child', Self__c = parent.Id);
// next transaction
delete [SELECT Id FROM Account WHERE Name = 'sbs88d gone'];
delete [SELECT Id FROM Sb_Hist__c WHERE Name = 'sbs88d parent'];
merge [SELECT Id FROM Account WHERE Name = 'sbs88d master'][0] [SELECT Id FROM Account WHERE Name = 'sbs88d loser'];
// next transaction
Set<Id> accounts = new Map<Id, Account>([SELECT Id FROM Account WHERE Name LIKE 'sbs88d%' ALL ROWS]).keySet();
for (AccountHistory h : [SELECT Field, Account.Name, Account.IsDeleted FROM AccountHistory WHERE AccountId IN :accounts AND Field = 'created' ORDER BY AccountId ALL ROWS]) {
    System.debug('history ' + h.Account?.Name + ' ' + h.Account?.IsDeleted);
}
for (Contact c : [SELECT LastName, Account.Name, AccountId FROM Contact WHERE LastName = 'sbs88d contact' ALL ROWS]) {
    System.debug('contact all rows ' + c.Account?.Name + ' ' + (c.AccountId != null));
}
for (Sb_Hist__c c : [SELECT Self__r.Name, Self__c FROM Sb_Hist__c WHERE Name = 'sbs88d child' ALL ROWS]) {
    System.debug('custom all rows ' + c.Self__r?.Name + ' ' + (c.Self__c != null));
}
for (Sb_Hist__c c : [SELECT Self__r.Name, Self__c FROM Sb_Hist__c WHERE Name = 'sbs88d child']) {
    System.debug('custom ' + c.Self__r?.Name + ' ' + (c.Self__c != null));
}
System.debug('filtered ' + [SELECT COUNT() FROM Contact WHERE LastName = 'sbs88d contact' AND Account.Name = 'sbs88d gone' ALL ROWS]);
