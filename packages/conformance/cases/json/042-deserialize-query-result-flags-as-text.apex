// JSON.deserialize of a child query result whose `done` and `totalSize` are text, as a copy through JSONGenerator.writeString leaves them.
for (String flags : new List<String>{ '"totalSize":"1","done":"true"', '"totalSize":"1","done":"TRUE"', '"totalSize":"1","done":"false"', '"totalSize":"1","done":"yes"', '"totalSize":1,"done":false', '"totalSize":1,"done":1', '"totalSize":1' }) {
  String input = '{"Name":"k","Contacts":{' + flags + ',"records":[{"LastName":"c1"}]}}';
  try {
    Account a = (Account) JSON.deserialize(input, Account.class);
    System.debug(flags + ' -> ' + a.Contacts.size());
  } catch (Exception e) {
    System.debug(flags + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
  }
}
