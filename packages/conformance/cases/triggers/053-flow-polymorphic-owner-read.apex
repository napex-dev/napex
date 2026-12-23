// The before-save flow Sb_Owner_Read on Sb_Flow__c, started by Mode__c = 'ownerread', sets Note__c to `$Record.Owner:User.Email`, the
// owner's email through the polymorphic Owner. The owner of a new record is the running user.
User me = [SELECT Id, Email FROM User WHERE Id = :UserInfo.getUserId()];
Sb_Flow__c a = new Sb_Flow__c(Name = 'a', Mode__c = 'ownerread');
Sb_Flow__c b = new Sb_Flow__c(Name = 'b', Mode__c = 'other', Note__c = 'keep');
insert new List<Sb_Flow__c>{ a, b };
Sb_Flow__c saved = [SELECT OwnerId, Note__c FROM Sb_Flow__c WHERE Id = :a.Id];
System.debug('A owner is me ' + (saved.OwnerId == me.Id));
System.debug('A owner read ' + (saved.Note__c == me.Email) + ' ' + (me.Email != null));
System.debug('A gated ' + [SELECT Note__c FROM Sb_Flow__c WHERE Id = :b.Id].Note__c);
