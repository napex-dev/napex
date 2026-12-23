Account a = new Account(Name = 'Acme');
insert a;
insert new Sb_Child__c(Parent__c = a.Id);
