insert new Account(Name = 'Dyn A', Industry = 'Energy');
insert new Account(Name = 'Dyn B', Industry = 'Banking');
Map<String, Object> binds = new Map<String, Object>{ 'nm' => 'Dyn A', 'unused' => 5 };
List<Account> rows = Database.queryWithBinds('SELECT Name FROM Account WHERE Name = :nm', binds, AccessLevel.USER_MODE);
System.debug(rows);
Map<String, Object> inBinds = new Map<String, Object>{ 'names' => new List<String>{ 'Dyn A', 'Dyn B' } };
System.debug(Database.queryWithBinds('SELECT Name FROM Account WHERE Name IN :names ORDER BY Name', inBinds, AccessLevel.USER_MODE).size());
System.debug(Database.countQueryWithBinds('SELECT COUNT() FROM Account WHERE Name IN :names', inBinds, AccessLevel.USER_MODE));
