// What a relationship from one custom metadata type to another holds, on records of getInstance, getAll and SOQL.
Sb_NpspGroup__mdt open = Sb_NpspGroup__mdt.getInstance('Sb_Open');
Sb_NpspItem__mdt ant = Sb_NpspItem__mdt.getInstance('Sb_Ant');
Sb_NpspItem__mdt dog = Sb_NpspItem__mdt.getInstance('Sb_Dog');
System.debug(ant.Group__c == open.Id);
System.debug(String.valueOf(ant.Group__c).length());
System.debug(dog.Group__c);
System.debug(Sb_NpspItem__mdt.getAll().get('Sb_Cat').Group__c == Sb_NpspGroup__mdt.getInstance('Sb_Shut').Id);
System.debug(ant.Group__r == null);
if (ant.Group__r != null) {
    System.debug(ant.Group__r.DeveloperName);
    System.debug(ant.Group__r.Off__c);
}
System.debug(dog.Group__r);
// The parent of a record from getInstance carries its DeveloperName only.
Sb_NpspItem__mdt cat = Sb_NpspItem__mdt.getInstance('Sb_Cat');
System.debug(cat.Group__r.DeveloperName);
System.debug(cat.Group__r.Off__c);
System.debug(cat.Group__r.MasterLabel);
System.debug(cat.Group__r.Id);
System.debug(cat.Group__r.getPopulatedFieldsAsMap().keySet());
Sb_NpspPart__mdt leg = Sb_NpspPart__mdt.getInstance('Sb_Leg');
System.debug(leg.Item__r.DeveloperName);
System.debug(leg.Item__r.Group__c);
System.debug(leg.Item__r.Group__r);
Sb_NpspItem__mdt queried = [SELECT Group__c FROM Sb_NpspItem__mdt WHERE DeveloperName = 'Sb_Ant'];
System.debug(queried.Group__c == open.Id);
try {
    System.debug(queried.Group__r == null);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Sb_NpspItem__mdt parented = [SELECT Group__c, Group__r.DeveloperName, Group__r.Off__c FROM Sb_NpspItem__mdt WHERE DeveloperName = 'Sb_Ant'];
System.debug(parented.Group__r.DeveloperName);
System.debug(parented.Group__r.Off__c);
System.debug(parented.Group__r.Id == open.Id);
System.debug([SELECT Group__r.DeveloperName FROM Sb_NpspItem__mdt WHERE DeveloperName = 'Sb_Dog'].Group__r);
System.debug([SELECT Item__r.Group__r.DeveloperName FROM Sb_NpspPart__mdt WHERE DeveloperName = 'Sb_Leg'].Item__r.Group__r.DeveloperName);
System.debug([SELECT Item__r.Group__r.DeveloperName FROM Sb_NpspPart__mdt WHERE DeveloperName = 'Sb_Tail'].Item__r.Group__r);
