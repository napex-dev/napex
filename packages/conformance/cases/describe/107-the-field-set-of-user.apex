// The one field set a standard object has in an org that defines none: User's.
Map<String, Schema.FieldSet> sets = User.SObjectType.getDescribe().fieldSets.getMap();
for (String key : sets.keySet()) {
  Schema.FieldSet fs = sets.get(key);
  System.debug(key + ' | ' + fs.getName() + ' | ' + fs.getLabel() + ' | ' + fs.getDescription() + ' | ' + fs.getNameSpace() + ' | ' + fs.getSObjectType());
  for (Schema.FieldSetMember m : fs.getFields()) {
    System.debug('  ' + m.getFieldPath() + ' ' + m.getLabel() + ' ' + m.getRequired() + ' ' + m.getType());
  }
}
