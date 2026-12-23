insert new Account(Name = 'Acme');
Account a = [SELECT Name FROM Account];
a.Name = 'Changed';
System.debug([SELECT Name FROM Account]);
update a;
System.debug([SELECT Name FROM Account]);
