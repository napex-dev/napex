// A list of several objects is saved a run at a time; the parent a run's roll-up moves is saved when that run is.
Sb_RollTop__c top = new Sb_RollTop__c(Name = 'T');
insert top;
Sb_Roll__c roll = new Sb_Roll__c(Name = 'R', Top__c = top.Id);
insert roll;
System.debug('--- insert mixed');
insert new List<SObject>{
    new Sb_RollKid__c(Roll__c = roll.Id, Amount__c = 5),
    new Account(Name = 'Sb Mixed Roll'),
    new Sb_RollKid__c(Roll__c = roll.Id, Amount__c = 7)
};
System.debug('--- read');
Sb_Roll__c now = [SELECT Kids__c, Sum__c, BigKids__c FROM Sb_Roll__c WHERE Id = :roll.Id];
System.debug(now.Kids__c + ' ' + now.Sum__c + ' ' + now.BigKids__c);
