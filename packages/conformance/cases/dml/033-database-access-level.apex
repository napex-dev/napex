Database.DmlOptions o = new Database.DmlOptions();
o.optAllOrNone = false;
List<Database.SaveResult> a = Database.insert(new List<Account>{ new Account(Name = 'A') }, o, AccessLevel.USER_MODE);
System.debug('a=' + a[0].isSuccess());
List<Database.SaveResult> b = Database.insert(new List<Account>{ new Account(Name = 'B') }, false, AccessLevel.USER_MODE);
System.debug('b=' + b[0].isSuccess());
List<Database.SaveResult> c = Database.insert(new List<Account>{ new Account() }, false, AccessLevel.USER_MODE);
System.debug('c=' + c[0].isSuccess());
Account u = new Account(Name = 'D');
insert u;
u.Name = 'E';
List<Database.SaveResult> d = Database.update(new List<Account>{ u }, o, AccessLevel.USER_MODE);
System.debug('d=' + d[0].isSuccess());
try {
    Database.insert(new List<Account>{ new Account() }, true, AccessLevel.USER_MODE);
} catch (DmlException e) {
    System.debug('caught ' + e.getMessage());
}
List<Database.DeleteResult> r = Database.delete(new List<Account>{ u }, false, AccessLevel.USER_MODE);
System.debug('r=' + r[0].isSuccess());
