// variant: default
// A required picklist (Stage__c, no default of its own) left empty on insert takes the value its record type marks as default: the RecordTypeId the row names, else the running user's default record type.
Map<String, Schema.RecordTypeInfo> infos = Sb_RtPick__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName();
List<String> names = new List<String>(infos.keySet());
names.sort();
System.debug('record types ' + names);
names.remove(names.indexOf('Master'));
Sb_RtPick__c none = new Sb_RtPick__c(Name = 'no type');
Database.SaveResult r0 = Database.insert(none, false);
System.debug('1 no record type: ' + r0.isSuccess() + ' ' + (r0.isSuccess() ? '' : r0.getErrors()[0].getStatusCode() + ' | ' + r0.getErrors()[0].getMessage()));
if (r0.isSuccess()) {
    Sb_RtPick__c b0 = [SELECT Stage__c, RecordTypeId FROM Sb_RtPick__c WHERE Id = :none.Id];
    System.debug('1 stage ' + b0.Stage__c + ' type ' + [SELECT DeveloperName FROM RecordType WHERE Id = :b0.RecordTypeId].DeveloperName);
}
for (String n : names) {
    Sb_RtPick__c rec = new Sb_RtPick__c(Name = n, RecordTypeId = infos.get(n).getRecordTypeId());
    Database.SaveResult r = Database.insert(rec, false);
    System.debug('2 ' + n + ': ' + r.isSuccess() + ' ' + (r.isSuccess() ? [SELECT Stage__c FROM Sb_RtPick__c WHERE Id = :rec.Id].Stage__c : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage()));
}
Sb_RtPick__c explicit = new Sb_RtPick__c(Name = 'explicit', RecordTypeId = infos.get('Sb_RtFirst').getRecordTypeId(), Stage__c = 'C');
insert explicit;
System.debug('3 explicit ' + [SELECT Stage__c FROM Sb_RtPick__c WHERE Id = :explicit.Id].Stage__c);
Database.SaveResult nulled = Database.insert(new Sb_RtPick__c(Name = 'null', RecordTypeId = infos.get('Sb_RtFirst').getRecordTypeId(), Stage__c = null), false);
System.debug('4 explicit null: ' + nulled.isSuccess() + ' ' + (nulled.isSuccess() ? '' : nulled.getErrors()[0].getStatusCode() + ' | ' + nulled.getErrors()[0].getMessage()));
Map<String, Schema.RecordTypeInfo> oneInfos = Sb_RtOne__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName();
List<String> oneNames = new List<String>(oneInfos.keySet());
oneNames.sort();
Sb_RtOne__c one =new Sb_RtOne__c(Name = 'single');
Database.SaveResult r1 = Database.insert(one, false);
System.debug('5 single record type: ' + r1.isSuccess() + ' ' + (r1.isSuccess() ? [SELECT Stage__c FROM Sb_RtOne__c WHERE Id = :one.Id].Stage__c : r1.getErrors()[0].getStatusCode() + ' | ' + r1.getErrors()[0].getMessage()));
if (r1.isSuccess()) System.debug('5 single stored type is the sole type ' + ([SELECT RecordTypeId FROM Sb_RtOne__c WHERE Id = :one.Id].RecordTypeId == oneInfos.get('Sb_RtOnly').getRecordTypeId()));
Sb_RtPick__c upd =new Sb_RtPick__c(Name = 'upd', RecordTypeId = infos.get('Sb_RtSecond').getRecordTypeId());
insert upd;
upd.Stage__c = null;
Database.SaveResult u = Database.update(upd, false);
System.debug('6 update to null: ' + u.isSuccess() + ' ' + (u.isSuccess() ? '' : u.getErrors()[0].getStatusCode() + ' | ' + u.getErrors()[0].getMessage()));
