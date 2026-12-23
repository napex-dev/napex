Sb_Parent__c p = new Sb_Parent__c(Name = 'P');
insert p;
Sb_Child__c c = new Sb_Child__c(Parent__c = p.Id);
insert c;
delete p;
update c;
