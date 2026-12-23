for (String c : new List<String>{
  '{"records":[{"LastName":"x"}]}',
  '{"totalSize":1,"records":[{"LastName":"x"}]}',
  '{"done":true,"records":[{"LastName":"x"}]}',
  '{"totalSize":1,"done":true,"records":[{"LastName":"x"}]}',
  '{"totalSize":5,"done":true,"records":[{"LastName":"x"}]}',
  '{"totalSize":1,"done":false,"records":[{"LastName":"x"}]}',
  '{"records":[]}',
  '{"totalSize":0,"records":[]}',
  '{"totalSize":0,"done":true,"records":[]}',
  '{"done":true,"totalSize":1,"records":[{"LastName":"x"},{"LastName":"y"}]}',
  '{"records":[{"LastName":"x"}],"totalSize":1,"done":true}',
  '{"done":true,"records":[{"LastName":"x"}],"totalSize":1}',
  '{"totalSize":1,"done":true,"nextRecordsUrl":null,"records":[{"LastName":"x"}]}',
  '{"totalSize":1,"done":true,"other":1,"records":[{"LastName":"x"}]}'
}) {
  try {
    Account a = (Account) JSON.deserialize('{"Contacts":' + c + '}', Account.class);
    System.debug(c + ' size=' + a.Contacts.size());
  } catch (Exception e) {
    System.debug(c + ' ' + e.getTypeName() + ': ' + e.getMessage());
  }
}
