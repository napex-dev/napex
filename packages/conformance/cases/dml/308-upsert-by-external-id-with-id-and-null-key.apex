// Upsert on an external id with a record that has an Id and a null key (the Id is not used to match), and a record whose Id was set to null to match by its key.
insert new Sb_Parent__c(Name = 'Uni One', Ext__c = 'uni-1');
Sb_Parent__c one = [SELECT Id, Name, Ext__c FROM Sb_Parent__c WHERE Ext__c = 'uni-1'];
Id oneId = one.Id;
one.Name = 'Uni One Renamed';
one.Ext__c = null;
Database.UpsertResult r1 = Database.upsert(one, Sb_Parent__c.Ext__c, false);
System.debug('id and null key ' + r1.isSuccess() + ' ' + r1.isCreated() + ' ' + r1.getErrors());
try {
    Database.upsert(one, Sb_Parent__c.Ext__c);
    System.debug('id and null key all or none: no exception');
} catch (Exception e) { System.debug('id and null key all or none: ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('stored ' + [SELECT Name FROM Sb_Parent__c WHERE Id = :oneId].Name);

Sb_Parent__c two = new Sb_Parent__c(Name = 'Uni Two', Ext__c = 'uni-2');
insert two;
two.Name = 'Uni Two Renamed';
Id twoId = two.Id;
two.Id = null;
Database.UpsertResult r2 = Database.upsert(two, Sb_Parent__c.Ext__c);
System.debug('null id, key matches ' + r2.isSuccess() + ' ' + r2.isCreated() + ' ' + (r2.getId() == twoId));
System.debug('stored ' + [SELECT Name FROM Sb_Parent__c WHERE Id = :twoId].Name);
System.debug('record id set ' + (two.Id == twoId));

// What the triggers of an object see of a row the key matched, and of one it did not.
Sb_Alert__c three = new Sb_Alert__c(Name = 'UpsKey Three', Ext__c = 'uni-3');
insert three;
Dml_AlertTrace.log.clear();
Sb_Alert__c matched = new Sb_Alert__c(Name = 'UpsKey Three Renamed', Ext__c = 'uni-3');
Sb_Alert__c fresh = new Sb_Alert__c(Name = 'UpsKey Four', Ext__c = 'uni-4');
List<Database.UpsertResult> rs = Database.upsert(new List<Sb_Alert__c>{ matched, fresh }, Sb_Alert__c.Ext__c);
for (Database.UpsertResult r : rs) System.debug('trigger upsert ' + r.isSuccess() + ' ' + r.isCreated());
for (String line : Dml_AlertTrace.log) System.debug('trace ' + line);
System.debug('stored ' + [SELECT Name FROM Sb_Alert__c WHERE Ext__c = 'uni-3'].Name);
