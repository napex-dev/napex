// variant: default
// The record type a record without one is saved with when the running user's profile (Admin) makes Sb_DefB the default of Sb_RtDef__c: the describe's default mapping, an insert without a RecordTypeId and with one.
Map<String, Schema.RecordTypeInfo> infos = Sb_RtDef__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName();
List<String> names = new List<String>(infos.keySet());
names.sort();
for (String n : names) System.debug(n + ': default mapping ' + infos.get(n).isDefaultRecordTypeMapping());
Sb_RtDef__c fresh = new Sb_RtDef__c(Name = 'fresh');
System.debug('before the insert RecordTypeId is null ' + (fresh.RecordTypeId == null));
insert fresh;
System.debug('stored without one: ' + [SELECT RecordType.DeveloperName FROM Sb_RtDef__c WHERE Id = :fresh.Id].RecordType.DeveloperName);
Sb_RtDef__c a = new Sb_RtDef__c(Name = 'a', RecordTypeId = infos.get('Sb_DefA').getRecordTypeId());
insert a;
System.debug('stored with Sb_DefA: ' + [SELECT RecordType.DeveloperName FROM Sb_RtDef__c WHERE Id = :a.Id].RecordType.DeveloperName);
List<Sb_RtDef__c> many = new List<Sb_RtDef__c>{ new Sb_RtDef__c(Name = 'm1'), new Sb_RtDef__c(Name = 'm2') };
insert many;
for (Sb_RtDef__c r : [SELECT Name, RecordType.DeveloperName FROM Sb_RtDef__c WHERE Id IN :many ORDER BY Name]) System.debug('bulk ' + r.Name + ': ' + r.RecordType.DeveloperName);
