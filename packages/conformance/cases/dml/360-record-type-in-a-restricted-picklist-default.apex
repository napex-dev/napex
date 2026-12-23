// variant: default
// A restricted picklist whose default value is $RecordType.Name: the running user's default record type (Sb_StrictOne, from the Admin profile) when the insert names none, and a record type whose name is no value of the picklist.
Map<String, Schema.RecordTypeInfo> infos = Sb_RtStrict__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName();
Id odd = infos.get('Sb_StrictOdd').getRecordTypeId();
List<Sb_RtStrict__c> rows = new List<Sb_RtStrict__c>{
    new Sb_RtStrict__c(Name = '1 none'),
    new Sb_RtStrict__c(Name = '2 null type', RecordTypeId = null),
    new Sb_RtStrict__c(Name = '3 one', RecordTypeId = infos.get('Sb_StrictOne').getRecordTypeId()),
    new Sb_RtStrict__c(Name = '4 odd', RecordTypeId = odd),
    new Sb_RtStrict__c(Name = '5 odd set', RecordTypeId = odd, Kind__c = 'Kind Two'),
    new Sb_RtStrict__c(Name = '6 odd set to null', RecordTypeId = odd, Kind__c = null)
};
List<Database.SaveResult> results = Database.insert(rows, false);
for (Integer i = 0; i < rows.size(); i++) {
    if (!results[i].isSuccess()) System.debug(rows[i].Name + ' refused ' + results[i].getErrors()[0].getStatusCode() + ' | ' + results[i].getErrors()[0].getMessage() + ' | ' + results[i].getErrors()[0].getFields());
}
for (Sb_RtStrict__c r : [SELECT Name, Kind__c, RecordType.DeveloperName FROM Sb_RtStrict__c ORDER BY Name]) System.debug(r.Name + ' type ' + r.RecordType.DeveloperName + ' kind ' + r.Kind__c);
