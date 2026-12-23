// The single-record overloads of Database.upsert with an SObjectField, and the upsert statement with an external id field.
Sb_Parent__c a = new Sb_Parent__c(Name = 'Us One', Ext__c = 'us-1', Score__c = 1);
try {
    Database.UpsertResult r = Database.upsert(a, Sb_Parent__c.Ext__c);
    System.debug('(rec, field) ' + r.isSuccess() + ' created ' + r.isCreated() + ' id ' + (a.Id != null));
} catch (Exception e) { System.debug('(rec, field): ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Database.UpsertResult r = Database.upsert(new Sb_Parent__c(Name = 'Us One changed', Ext__c = 'us-1', Score__c = 2), Sb_Parent__c.Ext__c, true);
    System.debug('(rec, field, true) ' + r.isSuccess() + ' created ' + r.isCreated() + ' same id ' + (r.getId() == a.Id));
} catch (Exception e) { System.debug('(rec, field, true): ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Database.UpsertResult r = Database.upsert(new Sb_Parent__c(Name = 'Us Two', Ext__c = 'us-2'), Sb_Parent__c.Ext__c, false, AccessLevel.USER_MODE);
    System.debug('(rec, field, false, level) ' + r.isSuccess() + ' created ' + r.isCreated());
} catch (Exception e) { System.debug('(rec, field, false, level): ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Database.UpsertResult r = Database.upsert(new Sb_Parent__c(Name = 'Us Three', Ext__c = 'us-3'), Sb_Parent__c.Ext__c, AccessLevel.USER_MODE);
    System.debug('(rec, field, level) ' + r.isSuccess() + ' created ' + r.isCreated());
} catch (Exception e) { System.debug('(rec, field, level): ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Database.UpsertResult r = Database.upsert(new Sb_Parent__c(Ext__c = 'us-4'), Sb_Parent__c.Ext__c, false);
    System.debug('missing name ' + r.isSuccess() + ' created ' + r.isCreated() + ' ' + r.getErrors());
} catch (Exception e) { System.debug('missing name: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    upsert new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'Us Five', Ext__c = 'us-5'), new Sb_Parent__c(Name = 'Us One by statement', Ext__c = 'us-1') } Sb_Parent__c.Ext__c;
    System.debug('statement ok ' + [SELECT Name FROM Sb_Parent__c WHERE Ext__c = 'us-1'].Name);
} catch (Exception e) { System.debug('statement: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    upsert new Sb_Parent__c(Ext__c = 'us-6') Sb_Parent__c.Ext__c;
    System.debug('statement without name: no exception');
} catch (Exception e) { System.debug('statement without name: ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('dml statements ' + Limits.getDmlStatements() + ' rows ' + Limits.getDmlRows());
delete [SELECT Id FROM Sb_Parent__c WHERE Ext__c LIKE 'us-%'];
