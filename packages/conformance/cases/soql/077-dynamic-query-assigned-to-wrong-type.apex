insert new Account(Name = 'a1');
try {
  List<Contact> cs = Database.query('SELECT Id FROM Account');
  System.debug(cs.size());
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  List<Contact> cs = Database.query('SELECT Id FROM Account WHERE Name = \'none\'');
  System.debug('ok ' + cs.size());
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Account[] arr = Database.query('SELECT Id FROM Account');
System.debug(arr.size());
List<Account> viaNull = (List<Account>) null;
System.debug(viaNull);
