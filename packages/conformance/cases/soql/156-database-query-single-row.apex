// Database.query in a slot or cast of one object is that object's one row, as an inline query is.
insert new List<Account>{ new Account(Name = 'Single One'), new Account(Name = 'Twin'), new Account(Name = 'Twin') };
Account viaCast = (Account) Database.query('SELECT Name FROM Account WHERE Name = \'Single One\'');
System.debug(viaCast.Name);
Account viaAssign = Database.query('SELECT Name FROM Account WHERE Name = \'Single One\'');
System.debug(viaAssign.Name);
SObject viaSObject = Database.query('SELECT Name FROM Account WHERE Name = \'Single One\'');
System.debug(viaSObject.get('Name'));
List<Account> asList = Database.query('SELECT Name FROM Account WHERE Name = \'Single One\'');
System.debug(asList.size());
Id qid = Database.query('SELECT Id FROM Account WHERE Name = \'Single One\'')[0].Id;
Account viaBind = (Account) Database.queryWithBinds('SELECT Name FROM Account WHERE Id = :qid', new Map<String, Object>{ 'qid' => qid }, AccessLevel.USER_MODE);
System.debug(viaBind.Name);
try {
  Account none = (Account) Database.query('SELECT Name FROM Account WHERE Name = \'Nobody\'');
  System.debug(none);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  Account many = (Account) Database.query('SELECT Name FROM Account WHERE Name = \'Twin\'');
  System.debug(many);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  Contact wrong = (Contact) Database.query('SELECT Name FROM Account WHERE Name = \'Single One\'');
  System.debug(wrong);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  Account none = Database.query('SELECT Name FROM Account WHERE Name = \'Nobody\'');
  System.debug(none);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
