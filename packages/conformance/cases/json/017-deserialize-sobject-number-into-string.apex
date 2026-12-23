Account a = (Account) JSON.deserialize('{"Name": 5, "Phone": 1.50, "Site": true}', Account.class);
System.debug(a);
Account b = (Account) JSON.deserialize('{"Name": 12345678901234567890}', Account.class);
System.debug(b.Name);
Account c = (Account) JSON.deserialize('{"Name": 1e3}', Account.class);
System.debug(c.Name);
Account d = (Account) JSON.deserializeStrict('{"Name": 7}', Account.class);
System.debug(d.Name);
List<Account> l = (List<Account>) JSON.deserialize('[{"Name": 1}, {"Name": -2.0}]', List<Account>.class);
System.debug(l);
for (String input : new List<String>{ '{"Name": {"a": 1}}', '{"Name": [1]}', '{"Name": null}', '{"NumberOfEmployees": "x"}', '{"NumberOfEmployees": "5"}', '{"NumberOfEmployees": 5.5}', '{"IsDeleted": "true"}' }) {
  try {
    Account x = (Account) JSON.deserialize(input, Account.class);
    System.debug('ok ' + input + ' ' + x);
  } catch (Exception ex) {
    System.debug(ex.getTypeName() + ': ' + ex.getMessage());
  }
}
