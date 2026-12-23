Database.DmlOptions o = new Database.DmlOptions();
o.optAllOrNone = false;
List<Account> accs = new List<Account>{ new Account(Name = 'A'), new Account() };
List<Database.SaveResult> rs = Database.insert(accs, o);
System.debug('r0=' + rs[0].isSuccess());
System.debug('r1=' + rs[1].isSuccess());
Database.DmlOptions strict = new Database.DmlOptions();
strict.optAllOrNone = true;
try {
    Database.insert(new Account(), strict);
} catch (DmlException e) {
    System.debug('caught ' + e.getMessage());
}
Database.SaveResult one = Database.insert(new Account(Name = 'B'), o);
System.debug('one=' + one.isSuccess());
Account u = new Account(Name = 'C');
Database.insert(u, new Database.DmlOptions());
u.Name = 'D';
List<Database.SaveResult> ur = Database.update(new List<Account>{ u }, o);
System.debug('upd=' + ur[0].isSuccess());
Database.DmlOptions dflt = new Database.DmlOptions();
try {
    Database.insert(new Account(), dflt);
} catch (DmlException e) {
    System.debug('dflt caught ' + e.getMessage());
}
