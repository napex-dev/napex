insert new Account(Name = 'Lbl Own', Phone = '555');
List<Account> r = [SELECT Name, toLabel(Phone) FROM Account];
System.debug('static ' + r[0].Phone);
