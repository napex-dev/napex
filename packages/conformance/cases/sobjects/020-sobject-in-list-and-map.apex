List<Account> accounts = new List<Account>{ new Account(Name = 'a'), new Account(Name = 'b') };
System.debug(accounts);
Map<String, Account> byName = new Map<String, Account>();
for (Account a : accounts) byName.put(a.Name, a);
System.debug(byName.get('b').Name);
Set<Account> s = new Set<Account>{ new Account(Name = 'a'), new Account(Name = 'a') };
System.debug(s.size());
