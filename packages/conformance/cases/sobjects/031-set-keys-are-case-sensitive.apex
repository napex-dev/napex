Set<Account> s = new Set<Account>{ new Account(Name = 'a'), new Account(Name = 'A') };
System.debug(s.size());
Map<Account, Integer> m = new Map<Account, Integer>{ new Account(Name = 'k') => 1 };
System.debug(m.get(new Account(Name = 'k')));
