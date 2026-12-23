// WHERE and ORDER BY on a relationship between custom metadata types and on the fields of its parent.
Id openId = Sb_NpspGroup__mdt.getInstance('Sb_Open').Id;
for (Sb_NpspItem__mdt i : [SELECT DeveloperName FROM Sb_NpspItem__mdt WHERE Group__c = :openId ORDER BY DeveloperName]) System.debug('id ' + i.DeveloperName);
Sb_NpspItem__mdt cat = [SELECT Group__c FROM Sb_NpspItem__mdt WHERE DeveloperName = 'Sb_Cat'];
for (Sb_NpspItem__mdt i : [SELECT DeveloperName FROM Sb_NpspItem__mdt WHERE Group__c = :cat.Group__c]) System.debug('field ' + i.DeveloperName);
for (Sb_NpspItem__mdt i : [SELECT DeveloperName FROM Sb_NpspItem__mdt WHERE Group__r.DeveloperName = 'Sb_Open' ORDER BY DeveloperName]) System.debug('name ' + i.DeveloperName);
for (Sb_NpspItem__mdt i : [SELECT DeveloperName FROM Sb_NpspItem__mdt WHERE Group__r.Off__c = false ORDER BY DeveloperName]) System.debug('on ' + i.DeveloperName);
for (Sb_NpspItem__mdt i : [SELECT DeveloperName FROM Sb_NpspItem__mdt WHERE Group__c = null ORDER BY DeveloperName]) System.debug('none ' + i.DeveloperName);
String shut = cat.Group__c;
System.debug(Database.query('SELECT DeveloperName FROM Sb_NpspItem__mdt WHERE Group__c = :shut').size());
try {
    System.debug(Database.query('SELECT DeveloperName FROM Sb_NpspItem__mdt WHERE Group__c = \'Sb_Shut\'').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
