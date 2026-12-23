// Record types that no profile or permission set assigns to the running user, and an object with one that a permission set assigns: the describe, and what an insert stores.
List<SObjectType> types = new List<SObjectType>{ Sb_RtBare__c.SObjectType, Sb_RtLone__c.SObjectType, Sb_RtOne__c.SObjectType };
for (SObjectType t : types) {
    for (Schema.RecordTypeInfo i : t.getDescribe().getRecordTypeInfos()) {
        System.debug(String.valueOf(t) + ' ' + i.getDeveloperName() + ' master=' + i.isMaster() + ' available=' + i.isAvailable() + ' active=' + i.isActive() + ' default=' + i.isDefaultRecordTypeMapping());
    }
}
Map<String, Schema.RecordTypeInfo> bare = Sb_RtBare__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName();
Map<String, Schema.RecordTypeInfo> lone = Sb_RtLone__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName();
List<SObject> rows = new List<SObject>{
    new Sb_RtBare__c(Name = '1 omitted'),
    new Sb_RtBare__c(Name = '2 null', RecordTypeId = null),
    new Sb_RtBare__c(Name = '3 named', RecordTypeId = bare.get('Sb_BareA').getRecordTypeId()),
    new Sb_RtBare__c(Name = '4 master', RecordTypeId = bare.get('Master').getRecordTypeId()),
    new Sb_RtLone__c(Name = '5 omitted'),
    new Sb_RtLone__c(Name = '6 null', RecordTypeId = null),
    new Sb_RtLone__c(Name = '7 named', RecordTypeId = lone.get('Sb_LoneOnly').getRecordTypeId())
};
for (SObject row : rows) {
    Database.SaveResult r = Database.insert(row, false);
    String line = String.valueOf(row.get('Name')) + ' ' + r.isSuccess();
    if (!r.isSuccess()) line += ' ' + r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage().replaceAll('012\\w+', '<id>') + ' | ' + r.getErrors()[0].getFields();
    System.debug(line);
}
for (Sb_RtBare__c b : [SELECT Name, RecordType.DeveloperName, RecordTypeId FROM Sb_RtBare__c ORDER BY Name]) System.debug(b.Name + ' stored ' + b.RecordType.DeveloperName + ' null id ' + (b.RecordTypeId == null));
for (Sb_RtLone__c l : [SELECT Name, RecordType.DeveloperName, RecordTypeId FROM Sb_RtLone__c ORDER BY Name]) System.debug(l.Name + ' stored ' + l.RecordType.DeveloperName + ' null id ' + (l.RecordTypeId == null));
System.debug('sobject default ' + ((Sb_RtBare__c) Sb_RtBare__c.SObjectType.newSObject(null, true)).RecordTypeId);
