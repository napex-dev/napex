// Upsert on an external id with the awkward rows: duplicates in the list, a null key, a record with an Id and a key, (a key that is not an external id is a compile error: see dml/136-138).
insert new Sb_Parent__c(Name = 'Ued Existing', Ext__c = 'ued-1');
Id existing = [SELECT Id FROM Sb_Parent__c WHERE Ext__c = 'ued-1'].Id;
try {
    List<Database.UpsertResult> rs = Database.upsert(new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'Ued A', Ext__c = 'ued-2'), new Sb_Parent__c(Name = 'Ued B', Ext__c = 'ued-2') }, Sb_Parent__c.Ext__c, false);
    for (Database.UpsertResult r : rs) System.debug('dup ' + r.isSuccess() + ' ' + r.isCreated() + ' ' + r.getErrors());
} catch (Exception e) { System.debug('dup: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    List<Database.UpsertResult> rs = Database.upsert(new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'Ued Null 1'), new Sb_Parent__c(Name = 'Ued Null 2') }, Sb_Parent__c.Ext__c, false);
    for (Database.UpsertResult r : rs) System.debug('null key ' + r.isSuccess() + ' ' + r.isCreated() + ' ' + r.getErrors());
} catch (Exception e) { System.debug('null key: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    List<Database.UpsertResult> rs = Database.upsert(new List<Sb_Parent__c>{ new Sb_Parent__c(Id = existing, Name = 'Ued WithId', Ext__c = 'ued-1') }, Sb_Parent__c.Ext__c, false);
    System.debug('id and key ' + rs[0].isSuccess() + ' ' + rs[0].isCreated() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('id and key: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    List<Database.UpsertResult> rs = Database.upsert(new List<Sb_Parent__c>{ new Sb_Parent__c(Id = existing, Name = 'Ued OtherKey', Ext__c = 'ued-9') }, Sb_Parent__c.Ext__c, false);
    System.debug('id and another key ' + rs[0].isSuccess() + ' ' + rs[0].isCreated() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('id and another key: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Schema.SObjectField none = null;
    Database.upsert(new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'Ued NullField') }, none, false);
    System.debug('null field: no exception');
} catch (Exception e) { System.debug('null field: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    List<Sb_Parent__c> nothing = null;
    Database.upsert(nothing, Sb_Parent__c.Ext__c, false);
    System.debug('null list: no exception');
} catch (Exception e) { System.debug('null list: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    List<SObject> mixed = new List<SObject>{ new Sb_Parent__c(Name = 'Ued Mixed', Ext__c = 'ued-3'), new Account(Name = 'Ued Acc') };
    Database.upsert(mixed, Sb_Parent__c.Ext__c, false);
    System.debug('mixed: no exception');
} catch (Exception e) { System.debug('mixed: ' + e.getTypeName() + ': ' + e.getMessage()); }
delete [SELECT Id FROM Sb_Parent__c WHERE Ext__c LIKE 'ued-%' OR Name LIKE 'Ued %'];
delete [SELECT Id FROM Account WHERE Name = 'Ued Acc'];
