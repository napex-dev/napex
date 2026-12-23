Task t = (Task) JSON.deserialize('{"Subject": "s", "What": {"attributes": {"type": "Account"}, "Name": "acme"}, "Who": {"attributes": {"type": "Contact"}, "LastName": "doe"}}', Task.class);
System.debug(t.What.getSObjectType());
System.debug(t.What instanceof Account);
System.debug(t.What.get('Name'));
System.debug(t.Who.getSObjectType());
System.debug(t.Who.get('LastName'));
Task o = (Task) JSON.deserialize('{"Owner": {"attributes": {"type": "Group"}, "Name": "g"}}', Task.class);
System.debug(o.Owner.getSObjectType());
Task n = (Task) JSON.deserialize('{"Subject": "s", "What": null}', Task.class);
System.debug(n.What);
System.debug(n.getPopulatedFieldsAsMap().keySet());
for (String input : new List<String>{
    '{"What": {"attributes": {"type": "Contact"}, "LastName": "x"}}',
    '{"What": {"attributes": {"type": "Lead"}, "LastName": "x"}}',
    '{"Who": {"attributes": {"type": "Account"}, "Name": "x"}}',
    '{"What": {"LastName": "notype"}}'
}) {
  try {
    Task x = (Task) JSON.deserialize(input, Task.class);
    System.debug('ok ' + input);
  } catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
  }
}
System.debug(JSON.serialize(new Task(Subject = 's')));
