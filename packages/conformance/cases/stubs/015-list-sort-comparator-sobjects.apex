List<Account> l = new List<Account>{ new Account(Name = 'b'), new Account(Name = 'c'), new Account(Name = 'a') };
l.sort(new Stb_AccCmp());
for (Account a : l) System.debug(a.Name);
