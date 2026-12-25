// The AsyncApexJob rows of a future method and a batch job, and what each part of them saves, seen from later transactions.
insert new List<Account>{ new Account(Name = 'Sb_Scope 1'), new Account(Name = 'Sb_Scope 2'), new Account(Name = 'Sb_Scope 3') };
Sb_AsyncRows.later(false);
Sb_AsyncRows.later(true);
Database.executeBatch(new Sb_AsyncBatch(), 1);
System.debug('-- the transaction that started them');
Sb_AsyncRows.show();
System.debug([SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_Async%']);
// next transaction after 8 seconds
System.debug('-- later');
Sb_AsyncRows.show();
for (Account a : [SELECT Name, Description FROM Account WHERE Name LIKE 'Sb_Async%' ORDER BY Name]) {
    System.debug(a.Name + ' ' + a.Description);
}
delete [SELECT Id FROM Account WHERE Name LIKE 'Sb_Async%' OR Name LIKE 'Sb_Scope%'];
