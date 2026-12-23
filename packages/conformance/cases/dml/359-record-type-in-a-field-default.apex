// variant: default
// Fields whose default value reads $RecordType (Name, DeveloperName, Id): an insert that names each record type, one that names none or null, and fields set or set to null. Sb_ValTwo marks a default of Marked__c itself; the name of Sb_ValOdd is no value of the picklists, nor is that of Sb_ValMarks, which marks one of Marked__c; Sb_ValCase is named as a value in another case.
Map<String, Schema.RecordTypeInfo> infos = Sb_RtVal__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName();
List<Sb_RtVal__c> rows = new List<Sb_RtVal__c>{
    new Sb_RtVal__c(Name = '1 one', RecordTypeId = infos.get('Sb_ValOne').getRecordTypeId()),
    new Sb_RtVal__c(Name = '2 two', RecordTypeId = infos.get('Sb_ValTwo').getRecordTypeId()),
    new Sb_RtVal__c(Name = '3 odd', RecordTypeId = infos.get('Sb_ValOdd').getRecordTypeId()),
    new Sb_RtVal__c(Name = '4 none'),
    new Sb_RtVal__c(Name = '5 null type', RecordTypeId = null),
    new Sb_RtVal__c(Name = '6 set', RecordTypeId = infos.get('Sb_ValOne').getRecordTypeId(), Kind__c = 'Kind Two', Marked__c = 'Kind Two', RtName__c = 'mine'),
    new Sb_RtVal__c(Name = '7 set to null', RecordTypeId = infos.get('Sb_ValTwo').getRecordTypeId(), Kind__c = null, Marked__c = null, RtName__c = null),
    new Sb_RtVal__c(Name = '8 master', RecordTypeId = infos.get('Master').getRecordTypeId()),
    new Sb_RtVal__c(Name = '9 other case', RecordTypeId = infos.get('Sb_ValCase').getRecordTypeId()),
    new Sb_RtVal__c(Name = '9 unlisted and marked', RecordTypeId = infos.get('Sb_ValMarks').getRecordTypeId())
};
List<Database.SaveResult> results = Database.insert(rows, false);
for (Integer i = 0; i < rows.size(); i++) {
    if (!results[i].isSuccess()) System.debug(rows[i].Name + ' refused ' + results[i].getErrors()[0].getStatusCode() + ' | ' + results[i].getErrors()[0].getMessage());
}
for (Sb_RtVal__c r : [SELECT Name, Kind__c, Marked__c, RtName__c, RtDev__c, RtId__c, RecordTypeId, RecordType.DeveloperName FROM Sb_RtVal__c ORDER BY Name]) {
    System.debug(r.Name + ' type ' + r.RecordType.DeveloperName);
    System.debug('  kind ' + r.Kind__c + ' marked ' + r.Marked__c);
    System.debug('  name ' + r.RtName__c + ' developer name ' + r.RtDev__c);
    System.debug('  id length ' + (r.RtId__c == null ? null : r.RtId__c.length()) + ' is the type ' + (r.RtId__c != null && r.RecordTypeId != null && r.RtId__c.left(15) == String.valueOf(r.RecordTypeId).left(15)));
}
System.debug('in memory ' + rows[0].Kind__c + ' ' + rows[0].RtName__c);
