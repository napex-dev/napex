// variant: default
// What a before-save flow (names that contain flow) and a before trigger (names that start with trg) see of defaults that read $RecordType, and whether a trigger that changes RecordTypeId moves them.
Map<String, Schema.RecordTypeInfo> infos = Sb_RtVal__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName();
insert new Sb_RtVal__c(Name = 'trg one', RecordTypeId = infos.get('Sb_ValOne').getRecordTypeId());
insert new Sb_RtVal__c(Name = 'trg two', RecordTypeId = infos.get('Sb_ValTwo').getRecordTypeId());
insert new Sb_RtVal__c(Name = 'trg none');
insert new Sb_RtVal__c(Name = 'trg switch', RecordTypeId = infos.get('Sb_ValOne').getRecordTypeId());
insert new Sb_RtVal__c(Name = 'trg clear', RecordTypeId = infos.get('Sb_ValOne').getRecordTypeId());
insert new Sb_RtVal__c(Name = 'flow one', RecordTypeId = infos.get('Sb_ValOne').getRecordTypeId());
insert new Sb_RtVal__c(Name = 'flow two', RecordTypeId = infos.get('Sb_ValTwo').getRecordTypeId());
insert new Sb_RtVal__c(Name = 'flow none');
for (Sb_RtVal__c r : [SELECT Name, Kind__c, Marked__c, RtName__c, RtDev__c, Seen__c, RecordType.DeveloperName FROM Sb_RtVal__c ORDER BY Name]) {
    System.debug(r.Name + ' stored type ' + r.RecordType.DeveloperName + ' kind ' + r.Kind__c + ' marked ' + r.Marked__c + ' name ' + r.RtName__c + ' developer name ' + r.RtDev__c);
    if (r.Seen__c != null) System.debug('  flow saw ' + r.Seen__c);
}
Sb_RtVal__c moved = [SELECT Id FROM Sb_RtVal__c WHERE Name = 'flow one'];
moved.RecordTypeId = infos.get('Sb_ValTwo').getRecordTypeId();
update moved;
System.debug('after an update of the type ' + [SELECT Kind__c FROM Sb_RtVal__c WHERE Id = :moved.Id].Kind__c);
// A RecordTypeId set to null is refused on an insert: before the trigger, which would set one.
Database.SaveResult nulled = Database.insert(new Sb_RtVal__c(Name = 'trg null type', RecordTypeId = null), false);
System.debug('insert with a null type ' + nulled.isSuccess() + (nulled.isSuccess() ? '' : ' ' + nulled.getErrors()[0].getStatusCode() + ' | ' + nulled.getErrors()[0].getMessage()));
Database.SaveResult blanked = Database.insert(new Sb_RtVal__c(Name = 'trg blank type'), false);
System.debug('insert with a type the trigger sets to null ' + blanked.isSuccess() + (blanked.isSuccess() ? '' : ' ' + blanked.getErrors()[0].getStatusCode() + ' | ' + blanked.getErrors()[0].getMessage()));
