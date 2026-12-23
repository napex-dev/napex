// A picklist with a default value of its own (State__c, Open): an insert that leaves it out saves the default, one that sets it or sets it to null keeps that.
Sb_Parent__c none = new Sb_Parent__c(Name = 'no state');
insert none;
Sb_Parent__c held = new Sb_Parent__c(Name = 'held', State__c = 'Held');
insert held;
Sb_Parent__c blank = new Sb_Parent__c(Name = 'blank', State__c = null);
insert blank;
for (Sb_Parent__c p : [SELECT Name, State__c FROM Sb_Parent__c WHERE Id IN :new List<Id>{ none.Id, held.Id, blank.Id } ORDER BY Name]) {
    System.debug(p.Name + ' ' + p.State__c);
}
System.debug('in memory ' + none.State__c);
Sb_Parent__c fresh = new Sb_Parent__c(Name = 'fresh');
System.debug('new ' + fresh.State__c + ' ' + Sb_Parent__c.State__c.getDescribe().getDefaultValue());
