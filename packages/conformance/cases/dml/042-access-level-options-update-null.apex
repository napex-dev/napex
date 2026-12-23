Database.DmlOptions o = new Database.DmlOptions();
o.optAllOrNone = false;
Account a = new Account(Name = 'X');
Database.SaveResult s1 = Database.insert(a, o, AccessLevel.USER_MODE);
System.debug('s1=' + s1.isSuccess());
a.Name = 'Y';
Database.SaveResult s2 = Database.update(a, o, AccessLevel.USER_MODE);
System.debug('s2=' + s2.isSuccess());
List<Database.SaveResult> s3 = Database.update(new List<Account>(), o, AccessLevel.USER_MODE);
System.debug('s3=' + s3.size());
List<Database.SaveResult> s4 = Database.insert(new List<Account>(), o, AccessLevel.USER_MODE);
System.debug('s4=' + s4.size());
try {
    Database.insert(new Account(Name = 'Z'), o, null);
    System.debug('null level ok');
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
try {
    Database.update((List<Account>) null, o, AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
try {
    Database.update(new Account(), false, AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
Database.SaveResult s5 = Database.update(new Account(), false, AccessLevel.USER_MODE);
System.debug('s5=' + s5.isSuccess() + ' ' + s5.getErrors()[0].getMessage());
