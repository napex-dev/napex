// JSON.serialize of the members of User's field set: the `type` and `typeApex` written for each kind of field.
Schema.FieldSet fs = User.SObjectType.getDescribe().fieldSets.getMap().get('personalinfo_epim');
Set<String> seen = new Set<String>();
for (Schema.FieldSetMember m : fs.getFields()) {
  String json = JSON.serialize(m);
  String key = m.getType().name();
  if (seen.add(key)) {
    System.debug(json);
  }
}
