// A custom metadata type's metadata relationship to EntityDefinition: the field holds a standard object's name and a custom object's durable Id; __r reads the EntityDefinition.
String shown(String v) {
  return v != null && v.startsWith('01I') ? '01I.. ' + v.length() : v;
}
for (Sb_Entity__mdt e : [SELECT DeveloperName, Entity__c, Entity__r.QualifiedApiName, Entity__r.DeveloperName, Entity__r.Label FROM Sb_Entity__mdt ORDER BY DeveloperName]) {
  System.debug(e.DeveloperName + ' | ' + shown(e.Entity__c) + ' | ' + e.Entity__r?.QualifiedApiName + ' | ' + e.Entity__r?.DeveloperName + ' | ' + e.Entity__r?.Label);
}
// The metadata relationship to FieldDefinition holds the field's name; __r reads the FieldDefinition.
for (Sb_Entity__mdt e : [SELECT DeveloperName, Field__c, Field__r.QualifiedApiName, Field__r.DeveloperName, Field__r.Label FROM Sb_Entity__mdt WHERE Field__c != null ORDER BY DeveloperName]) {
  System.debug('field ' + e.DeveloperName + ' | ' + shown(e.Field__c) + ' | ' + e.Field__r?.QualifiedApiName + ' | ' + e.Field__r?.DeveloperName + ' | ' + e.Field__r?.Label);
}
for (Sb_Entity__mdt e : [SELECT DeveloperName FROM Sb_Entity__mdt WHERE Entity__r.DeveloperName = 'Sb_Rec']) {
  System.debug('where ' + e.DeveloperName);
}
List<Sb_Entity__mdt> all = Sb_Entity__mdt.getAll().values();
Map<String, String> byName = new Map<String, String>();
for (Sb_Entity__mdt e : all) {
  byName.put(e.DeveloperName, e.Entity__c);
}
System.debug(shown(byName.get('Custom')));
System.debug(shown(byName.get('Standard')));
System.debug(shown(byName.get('None')));
Sb_Entity__mdt custom = Sb_Entity__mdt.getInstance('Custom');
System.debug(shown(custom.Entity__c));
System.debug(custom.Entity__r == null);
System.debug(custom.Entity__r.QualifiedApiName);
Sb_Entity__mdt mock = new Sb_Entity__mdt(DeveloperName = 'Mock', Entity__c = 'Account');
System.debug(mock.Entity__c);
System.debug(mock.Entity__r == null);
