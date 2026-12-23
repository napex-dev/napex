// The upsert statement names the external id field bare: the object is the static type of the records (dlrs RollupJob: `upsert logEntry ParentId__c;`).
Sb_Parent__c a = new Sb_Parent__c(Name = 'Bare One', Ext__c = 'bare-1', Score__c = 1);
upsert a Ext__c;
System.debug('first created ' + (a.Id != null));
Id firstId = a.Id;
Sb_Parent__c b = new Sb_Parent__c(Name = 'Bare One changed', Ext__c = 'bare-1', Score__c = 2);
upsert b Ext__c;
System.debug('same id ' + (b.Id == firstId));
System.debug('rows ' + [SELECT COUNT() FROM Sb_Parent__c WHERE Ext__c = 'bare-1']);
List<Sb_Parent__c> many = new List<Sb_Parent__c>{
    new Sb_Parent__c(Name = 'Bare Two', Ext__c = 'bare-2', Score__c = 3),
    new Sb_Parent__c(Name = 'Bare One again', Ext__c = 'bare-1', Score__c = 4)
};
upsert many Ext__c;
System.debug('rows after list ' + [SELECT COUNT() FROM Sb_Parent__c WHERE Ext__c IN ('bare-1', 'bare-2')]);
System.debug('score ' + [SELECT Score__c FROM Sb_Parent__c WHERE Ext__c = 'bare-1'].Score__c);
