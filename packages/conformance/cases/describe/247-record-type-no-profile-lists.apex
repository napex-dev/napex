// An object whose only record type beside Master no profile and no permission set lists: the describe, and the record type a new record gets.
List<Schema.RecordTypeInfo> infos = Sb_NpspVal__c.SObjectType.getDescribe().getRecordTypeInfos();
for (Schema.RecordTypeInfo i : infos) System.debug(i.getDeveloperName() + ' default ' + i.isDefaultRecordTypeMapping() + ' available ' + i.isAvailable() + ' active ' + i.isActive());
Sb_NpspVal__c r = new Sb_NpspVal__c(Name = 'lone');
insert r;
Sb_NpspVal__c q = [SELECT RecordTypeId, RecordType.DeveloperName FROM Sb_NpspVal__c WHERE Id = :r.Id];
System.debug('stored ' + (q.RecordTypeId == null ? 'null' : q.RecordType.DeveloperName));
RecordType lone = [SELECT Id FROM RecordType WHERE SobjectType = 'Sb_NpspVal__c'];
Database.SaveResult named = Database.insert(new Sb_NpspVal__c(Name = 'named', RecordTypeId = lone.Id), false);
System.debug('named ' + named.isSuccess() + (named.isSuccess() ? '' : ' ' + named.getErrors()[0].getStatusCode() + ' ' + named.getErrors()[0].getMessage().replace(lone.Id, '<id>')));
System.debug('excluded ' + [SELECT COUNT() FROM Sb_NpspVal__c WHERE RecordTypeId NOT IN :new Set<Id>{ lone.Id }]);
delete [SELECT Id FROM Sb_NpspVal__c];
