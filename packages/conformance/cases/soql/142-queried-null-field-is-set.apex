// A field the query selected is set when its value is null; one it did not select is not. How the record prints, serializes and lists its populated fields.
List<String> out = new List<String>();
insert new Account(Name = 'qn1');
Account a = [SELECT Id, Name, Phone, Description FROM Account WHERE Name = 'qn1'];
out.add('isSet Phone ' + a.isSet('Phone') + ' Description ' + a.isSet('Description') + ' Website ' + a.isSet('Website'));
out.add('isSet token ' + a.isSet(Account.Phone));
out.add('populated ' + new List<String>(a.getPopulatedFieldsAsMap().keySet()).size());
Boolean hasPhone = a.getPopulatedFieldsAsMap().containsKey('Phone');
out.add('populated has Phone ' + hasPhone);
out.add('string ' + String.valueOf(a).replaceAll('001[A-Za-z0-9]{15}', 'ID'));
out.add('json ' + JSON.serialize(a).replaceAll('001[A-Za-z0-9]{15}', 'ID'));
out.add('read unselected ' + readUnselected(a));
Profile p = [SELECT Id, Name, Description, CreatedById FROM Profile WHERE Name = 'System Administrator'];
out.add('profile isSet Description ' + p.isSet('Description') + ' CreatedById ' + p.isSet('CreatedById'));
for (String s : out) System.debug(s);

String readUnselected(Account acc) {
  try { return String.valueOf(acc.Website); } catch (Exception e) { return e.getTypeName() + ' ' + e.getMessage(); }
}
