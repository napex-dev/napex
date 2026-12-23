// Members of one field set read twice: equal to each other, as set elements, and what JSON.serialize writes for them.
Schema.FieldSet fs = Sb_Rec__c.SObjectType.getDescribe().fieldSets.getMap().get('sb_listing');
List<Schema.FieldSetMember> first = fs.getFields();
List<Schema.FieldSetMember> second = fs.getFields();
System.debug('size ' + first.size());
System.debug('member equals ' + (first[0] == second[0]));
System.debug('member equals other ' + (first[0] == first[1]));
System.debug('hash equal ' + (first[0].hashCode() == second[0].hashCode()));
Set<Schema.FieldSetMember> a = new Set<Schema.FieldSetMember>(first);
Set<Schema.FieldSetMember> b = new Set<Schema.FieldSetMember>(second);
System.debug('set sizes ' + a.size() + ' ' + b.size());
System.debug('sets equal ' + (a == b));
try {
  System.debug('json ' + JSON.serialize(a, false));
} catch (Exception e) {
  System.debug('json -> ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
  System.debug('json one ' + JSON.serialize(first[0]));
} catch (Exception e) {
  System.debug('json one -> ' + e.getTypeName() + ': ' + e.getMessage());
}
