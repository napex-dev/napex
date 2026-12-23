Account a = new Account(Name = 'U1');
Database.UpsertResult r1 = Database.upsert(a, false, AccessLevel.USER_MODE);
System.debug('r1=' + r1.isSuccess() + ' created=' + r1.isCreated());
a.Name = 'U2';
Database.UpsertResult r2 = Database.upsert(a, true, AccessLevel.USER_MODE);
System.debug('r2=' + r2.isSuccess() + ' created=' + r2.isCreated());
List<Account> many = new List<Account>{ new Account(Name = 'M1'), new Account(Name = 'M2') };
List<Database.UpsertResult> r3 = Database.upsert(many, false, AccessLevel.USER_MODE);
System.debug('r3=' + r3.size() + ' ' + r3[0].isSuccess() + r3[1].isCreated());
List<Database.UpsertResult> r4 = Database.upsert(new List<Account>(), false, AccessLevel.USER_MODE);
System.debug('r4=' + r4.size());
List<Database.UpsertResult> r5 = Database.upsert(new List<Account>{ new Account() }, false, AccessLevel.USER_MODE);
System.debug('r5=' + r5[0].isSuccess() + ' ' + r5[0].getErrors()[0].getMessage());
Database.DeleteResult d1 = Database.delete(a, false, AccessLevel.USER_MODE);
System.debug('d1=' + d1.isSuccess());
List<Database.DeleteResult> d2 = Database.delete(new List<Account>(), true, AccessLevel.USER_MODE);
System.debug('d2=' + d2.size());
Database.DeleteResult d3 = Database.delete(many[0].Id, false, AccessLevel.USER_MODE);
System.debug('d3=' + d3.isSuccess());
List<Database.DeleteResult> d4 = Database.delete(new List<Id>{ many[1].Id }, false, AccessLevel.USER_MODE);
System.debug('d4=' + d4[0].isSuccess());
try {
    Database.upsert((Account) null, false, AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
try {
    Database.delete((List<Account>) null, false, AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
try {
    Database.insert((Account) null, true, AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
try {
    Database.upsert(new List<Account>{ new Account() }, true, AccessLevel.USER_MODE);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
