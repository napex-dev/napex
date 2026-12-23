insert new Account(Name = 'Dyn A', Industry = 'Energy');
insert new Account(Name = 'Dyn B', Industry = 'Banking');
List<Account> rows = Database.query('SELECT Name, Industry FROM Account WHERE Name LIKE \'Dyn %\' ORDER BY Name DESC LIMIT 5');
System.debug(rows);
System.debug(Database.countQuery('SELECT COUNT() FROM Account WHERE Name LIKE \'Dyn %\''));
List<Account> user = Database.query('SELECT Name FROM Account WHERE Name = \'Dyn A\'', AccessLevel.USER_MODE);
System.debug(user.size());
