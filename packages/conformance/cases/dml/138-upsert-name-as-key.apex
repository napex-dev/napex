// Upsert with the Name field of a custom object as the match field: refused at compile time or handled at run time.
try {
    List<Database.UpsertResult> rs = Database.upsert(new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'Ued Name') }, Sb_Parent__c.Name, false);
    System.debug('name as key ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('name as key: ' + e.getTypeName() + ': ' + e.getMessage()); }
delete [SELECT Id FROM Sb_Parent__c WHERE Name = 'Ued Name'];
