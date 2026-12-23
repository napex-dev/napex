Sb_Parent__c p = (Sb_Parent__c) JSON.deserialize('{"Name": "s", "Owner": {"attributes": {"type": "User"}, "LastName": "u"}}', Sb_Parent__c.class);
System.debug(p.Owner.getSObjectType());
System.debug(p.Owner.get('LastName'));
Sb_Parent__c p2 = (Sb_Parent__c) JSON.deserialize('{"Name": "s", "Owner": {"attributes": {"type": "User"}, "LastName": "g"}}', Sb_Parent__c.class);
System.debug(p2.Owner.getSObjectType());
System.debug(p2.Owner instanceof User);
Sb_Parent__c p3 = (Sb_Parent__c) JSON.deserialize('{"Name": "s", "Owner": null}', Sb_Parent__c.class);
System.debug(p3.Owner);
System.debug(p3.getPopulatedFieldsAsMap().keySet());
Sb_Parent__c p5 = (Sb_Parent__c) JSON.deserializeStrict('{"Name": "s", "Owner": {"attributes": {"type": "User"}, "LastName": "strict"}}', Sb_Parent__c.class);
System.debug(p5.Owner.get('LastName'));
for (String input : new List<String>{
    '{"Name": "s", "Owner": {"LastName": "notype"}}',
    '{"Owner": "text"}',
    '{"Owner": []}',
    '{"Owner": {"attributes": {"type": "Nope__c"}}}',
    '{"Owner": {"attributes": {"type": "Account"}, "Name": "a"}}',
    '{"Owner": {"attributes": {"type": "User"}, "Zzz": 1}}'
}) {
  try {
    Sb_Parent__c x = (Sb_Parent__c) JSON.deserialize(input, Sb_Parent__c.class);
    System.debug('ok ' + input + ' ' + x);
  } catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
  }
}
try {
  JSON.deserializeStrict('{"Owner": {"attributes": {"type": "User"}, "Zzz": 1}}', Sb_Parent__c.class);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
