// Database.upsert(List, SObjectField, Boolean) and (List, SObjectField, Boolean, AccessLevel): partial failure with allOrNone false and the exception with true.
insert new Sb_Parent__c(Name = 'Ua Existing', Ext__c = 'ua-1', Score__c = 1);
List<Sb_Parent__c> rows = new List<Sb_Parent__c>{
    new Sb_Parent__c(Name = 'Ua One again', Ext__c = 'ua-1', Score__c = 5),
    new Sb_Parent__c(Ext__c = 'ua-2'),
    new Sb_Parent__c(Name = 'Ua Three', Ext__c = 'ua-3')
};
try {
    List<Database.UpsertResult> rs = Database.upsert(rows, Sb_Parent__c.Ext__c, false);
    for (Integer i = 0; i < rs.size(); i++) System.debug('row ' + i + ' ' + rs[i].isSuccess() + ' created ' + rs[i].isCreated() + ' ' + rs[i].getErrors());
    System.debug('ids ' + (rows[0].Id != null) + ' ' + (rows[1].Id != null) + ' ' + (rows[2].Id != null));
} catch (Exception e) { System.debug('false: ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Sb_Parent__c> again = new List<Sb_Parent__c>{
    new Sb_Parent__c(Name = 'Ua Four', Ext__c = 'ua-4'),
    new Sb_Parent__c(Ext__c = 'ua-5')
};
try {
    Database.upsert(again, Sb_Parent__c.Ext__c, true);
    System.debug('true: no exception');
} catch (Exception e) { System.debug('true: ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('ua-4 saved ' + [SELECT COUNT() FROM Sb_Parent__c WHERE Ext__c = 'ua-4']);
try {
    List<Database.UpsertResult> rs = Database.upsert(again, Sb_Parent__c.Ext__c, false, AccessLevel.USER_MODE);
    for (Integer i = 0; i < rs.size(); i++) System.debug('mode row ' + i + ' ' + rs[i].isSuccess() + ' created ' + rs[i].isCreated() + ' ' + rs[i].getErrors());
} catch (Exception e) { System.debug('mode: ' + e.getTypeName() + ': ' + e.getMessage()); }
delete [SELECT Id FROM Sb_Parent__c WHERE Ext__c LIKE 'ua-%'];
