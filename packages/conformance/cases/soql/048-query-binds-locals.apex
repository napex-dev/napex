insert new Account(Name = 'Dyn A');
insert new Account(Name = 'Dyn B');
String nm = 'Dyn A';
List<String> names = new List<String>{ 'Dyn A', 'Dyn B' };
Integer cap = 1;
System.debug(Database.query('SELECT Name FROM Account WHERE Name = :nm').size());
System.debug(Database.query('SELECT Name FROM Account WHERE Name IN :names ORDER BY Name LIMIT :cap').size());
System.debug(Database.countQuery('SELECT COUNT() FROM Account WHERE Name IN :names'));
System.debug(Database.query('SELECT Name FROM Account WHERE Name = :NM').size());
