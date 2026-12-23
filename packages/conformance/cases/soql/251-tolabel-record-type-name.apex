// toLabel on a Record Type's Name, through a relationship and on RecordType itself.
Schema.RecordTypeInfo alpha = Sb_Parent__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName().get('Sb_Alpha');
insert new Sb_Parent__c(Name = 'Sb_tl', RecordTypeId = alpha.getRecordTypeId());
for (SObject r : Database.query('SELECT toLabel(RecordType.Name) label FROM Sb_Parent__c WHERE Name = \'Sb_tl\'')) {
    System.debug('aliased ' + r.getSObject('RecordType').get('label'));
    try {
        System.debug(r.getSObject('RecordType').get('Name'));
    } catch (Exception e) {
        System.debug(e.getMessage());
    }
}
for (Sb_Parent__c r : [SELECT toLabel(RecordType.Name) FROM Sb_Parent__c WHERE Name = 'Sb_tl']) {
    System.debug('unaliased ' + r.RecordType.Name);
}
for (SObject r : Database.query('select tolabel(recordtype.name) RecordTypeLabel from Sb_Parent__c where Name = \'Sb_tl\'')) {
    System.debug('lower case ' + r.getSObject('RecordType').get('RecordTypeLabel'));
}
for (RecordType t : [SELECT toLabel(Name) FROM RecordType WHERE SobjectType = 'Sb_Parent__c' AND DeveloperName = 'Sb_Alpha']) {
    System.debug('own ' + t.Name);
}
for (SObject t : Database.query('SELECT toLabel(Name) shown FROM RecordType WHERE SobjectType = \'Sb_Parent__c\' AND DeveloperName = \'Sb_Alpha\'')) {
    System.debug('own aliased ' + t.get('shown'));
    try {
        System.debug(t.get('Name'));
    } catch (Exception e) {
        System.debug(e.getMessage());
    }
}
insert new Sb_Parent__c(Name = 'Sb_tl none');
for (SObject r : Database.query('SELECT toLabel(RecordType.Name) label FROM Sb_Parent__c WHERE Name = \'Sb_tl none\'')) {
    System.debug('master ' + r.getSObject('RecordType'));
}
