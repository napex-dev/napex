Contact c = (Contact) JSON.deserialize('{"LastName": "L", "Account": {"Name": "p", "Owner": {"LastName": "o"}}}', Contact.class);
System.debug(c.Account.Name + ' ' + c.Account.Owner.LastName);
Contact cn = (Contact) JSON.deserialize('{"LastName": "L", "Account": null}', Contact.class);
System.debug(cn.Account);
Account a = (Account) JSON.deserialize('{"Name": "k", "Contacts": {"totalSize": 2, "done": true, "records": [{"LastName": "c1"}, {"LastName": "c2", "Title": "t"}]}}', Account.class);
System.debug(a.Contacts.size() + ' ' + a.Contacts[1].Title);
Account e = (Account) JSON.deserialize('{"Name": "k", "Contacts": {"totalSize": 0, "done": true, "records": []}}', Account.class);
System.debug(e.Contacts.size());
Account nn = (Account) JSON.deserialize('{"Name": "k", "Contacts": null}', Account.class);
System.debug(nn.getPopulatedFieldsAsMap().keySet());
List<Account> accs = (List<Account>) JSON.deserialize('[{"Name": "1", "Contacts": {"records": [{"LastName": "x"}]}}, null, {}]', List<Account>.class);
System.debug(accs.size());
try {
  System.debug(accs[0].Contacts.size());
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
System.debug(accs[1]);
System.debug(accs[2]);
try {
  System.debug(accs[0].Contacts[0].LastName);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
List<Account> none = (List<Account>) JSON.deserialize('[]', List<Account>.class);
System.debug(none.size());
System.debug((Account) JSON.deserialize('null', Account.class));
Account emptyObj = (Account) JSON.deserialize('{}', Account.class);
System.debug(emptyObj);
for (String input : new List<String>{
    '{"Name": "k", "Contacts": []}',
    '{"Name": "k", "Contacts": "x"}',
    '{"Name": "k", "Contacts": {"totalSize": 1}}',
    '{"Name": "k", "Contacts": {"records": {"a": 1}}}',
    '{"Name": "k", "Contacts": {"records": [1]}}',
    '{"LastName": "k", "Account": []}',
    '{"LastName": "k", "Account": "x"}',
    '[]',
    '5',
    '"x"'
}) {
  try {
    Object o = JSON.deserialize(input, input.startsWith('{"L') ? Contact.class : Account.class);
    System.debug('ok ' + input + ' ' + o);
  } catch (Exception ex) {
    System.debug(ex.getTypeName() + ': ' + ex.getMessage());
  }
}
