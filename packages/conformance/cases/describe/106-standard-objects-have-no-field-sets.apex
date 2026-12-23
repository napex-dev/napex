// The field sets of the standard objects: an org that defines none on them gives every standard object an empty map, whatever the object (Schema.FieldSet lookups walk the whole global describe).
Integer standardObjects = 0;
Integer withSets = 0;
List<String> names = new List<String>();
for (Schema.SObjectType t : Schema.getGlobalDescribe().values()) {
  Schema.DescribeSObjectResult d = t.getDescribe();
  if (d.isCustom()) continue;
  standardObjects++;
  Integer n = d.fieldSets.getMap().size();
  if (n > 0) {
    withSets++;
    names.add(d.getName());
  }
}
System.debug('standard objects walked ' + (standardObjects > 100));
System.debug('with field sets ' + withSets);
System.debug(names);
System.debug(AcceptedEventRelation.SObjectType.getDescribe().fieldSets.getMap());
System.debug(Account.SObjectType.getDescribe().fieldSets.getMap().isEmpty());
