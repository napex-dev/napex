// Upsert with Id as the match field, on a standard object: Database.upsert(List, Account.Id, ...) is the same as upsert by Id.
Account a = new Account(Name = 'Uid One');
insert a;
try {
    List<Database.UpsertResult> rs = Database.upsert(new List<Account>{ new Account(Id = a.Id, Name = 'Uid Changed'), new Account(Name = 'Uid New') }, Account.Id, false);
    System.debug('by Id ' + rs[0].isCreated() + ' ' + rs[1].isCreated() + ' ' + rs[0].isSuccess() + ' ' + rs[1].isSuccess());
} catch (Exception e) { System.debug('by Id: ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('names ' + [SELECT Name FROM Account WHERE Name LIKE 'Uid %' ORDER BY Name]);
try {
    List<Database.UpsertResult> rs = Database.upsert(new List<Account>{ new Account(Name = 'Uid Other') }, Account.Id, AccessLevel.USER_MODE);
    System.debug('by Id with level ' + rs[0].isCreated());
} catch (Exception e) { System.debug('by Id with level: ' + e.getTypeName() + ': ' + e.getMessage()); }
delete [SELECT Id FROM Account WHERE Name LIKE 'Uid %'];
