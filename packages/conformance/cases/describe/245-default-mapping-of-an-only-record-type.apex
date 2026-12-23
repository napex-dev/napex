// An object with one record type beside Master: which one the describe calls the default mapping, and which one a new record gets.
List<Schema.RecordTypeInfo> infos = Sb_RtOne__c.SObjectType.getDescribe().getRecordTypeInfos();
for (Schema.RecordTypeInfo i : infos) System.debug(i.getDeveloperName() + ' default ' + i.isDefaultRecordTypeMapping() + ' available ' + i.isAvailable());
Sb_RtOne__c r = new Sb_RtOne__c(Name = 'only', Stage__c = 'A');
Database.SaveResult sr = Database.insert(r, false);
if (sr.isSuccess()) {
    Sb_RtOne__c q = [SELECT RecordType.DeveloperName FROM Sb_RtOne__c WHERE Id = :r.Id];
    System.debug('stored ' + (q.RecordType == null ? 'none' : q.RecordType.DeveloperName));
} else System.debug(sr.getErrors()[0].getMessage());
