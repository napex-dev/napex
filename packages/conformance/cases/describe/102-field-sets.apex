// Schema.FieldSet and FieldSetMember of an object's source.
Schema.DescribeSObjectResult d = Sb_Rec__c.SObjectType.getDescribe();
Map<String, Schema.FieldSet> sets = d.fieldSets.getMap();
System.debug(sets.size());
List<String> keys = new List<String>(sets.keySet());
keys.sort();
System.debug(keys);
System.debug(sets.containsKey('sb_listing'));
System.debug(sets.containsKey('Sb_Listing'));
System.debug(sets.get('Sb_Listing') == null);
System.debug(sets.get('nope') == null);
Schema.FieldSet fs = sets.get('Sb_Listing');
System.debug(fs.getName());
System.debug(fs.getLabel());
System.debug(fs.getDescription());
System.debug(fs.getNameSpace());
System.debug(fs.getSObjectType());
System.debug(fs.getFields().size());
for (Schema.FieldSetMember m : fs.getFields()) {
  System.debug(m.getFieldPath() + ' | ' + m.getLabel() + ' | ' + m.getRequired() + ' | ' + m.getDBRequired() + ' | ' + m.getType());
  System.debug(m.getSObjectField());
}
// A member can name a field through a relationship.
for (Schema.FieldSetMember m : Sb_Child__c.SObjectType.getDescribe().fieldSets.getMap().get('Sb_Path').getFields()) {
  System.debug('path ' + m.getFieldPath() + ' | ' + m.getLabel() + ' | ' + m.getRequired() + ' | ' + m.getDBRequired() + ' | ' + m.getType());
  System.debug(m.getSObjectField());
}
Schema.FieldSet empty = sets.get('Sb_Empty');
System.debug(empty.getFields().size());
System.debug(empty.getDescription());
Schema.FieldSet direct = Schema.SObjectType.Sb_Rec__c.fieldSets.Sb_Listing;
System.debug(direct.getName());
System.debug(Sb_Rec__c.SObjectType.getDescribe().fieldSets.getMap().size());
System.debug(fs == sets.get('Sb_Listing'));
