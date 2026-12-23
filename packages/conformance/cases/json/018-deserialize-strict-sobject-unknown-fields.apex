for (String input : new List<String>{
    '{"Name": "x", "Nope__c": 1}',
    '{"Nope": 1}',
    '{"Name": "x", "Contacts": {"records": [{"LastName": "c", "Bad": 1}]}}',
    '{"Name": "x", "attributes": {"type": "Account"}}',
    '{"Name": "x", "Nope__r": {"Name": "y"}}'
}) {
  try {
    Account a = (Account) JSON.deserializeStrict(input, Account.class);
    System.debug('ok ' + input + ' ' + a);
  } catch (Exception ex) {
    System.debug(ex.getTypeName() + ': ' + ex.getMessage());
  }
}
try {
  JSON.deserializeStrict('[{"Name": "x"}, {"Zzz": 1}]', List<Account>.class);
} catch (Exception ex) {
  System.debug(ex.getTypeName() + ': ' + ex.getMessage());
}
try {
  JSON.deserializeStrict('{"Zzz": 1}', Contact.class);
} catch (Exception ex) {
  System.debug(ex.getTypeName() + ': ' + ex.getMessage());
}
try {
  JSON.deserialize(null, Account.class);
} catch (Exception ex) {
  System.debug(ex.getTypeName() + ': ' + ex.getMessage());
}
try {
  JSON.deserialize('', Account.class);
} catch (Exception ex) {
  System.debug(ex.getTypeName() + ': ' + ex.getMessage());
}
try {
  JSON.deserialize('{"Name": "x"}', null);
} catch (Exception ex) {
  System.debug(ex.getTypeName() + ': ' + ex.getMessage());
}
