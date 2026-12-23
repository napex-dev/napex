// new List<SObject>(typedList) with a List<Account> argument is refused when the script compiles.
List<Account> accs = new List<Account>{ new Account(Name = 'lt-040') };
List<SObject> copy = new List<SObject>(accs);
System.debug(copy.size());
