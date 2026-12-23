// A null argument picks the overload by the declared type of the variable (Ovn in classes/).
Set<Id> ids = null;
List<Account> accounts = null;
Ovn.Joined j = null;
Ovn.Other o = null;
Set<String> strings = null;
System.debug('1 ' + new Ovn().f(ids));
System.debug('2 ' + new Ovn().f(accounts));
System.debug('3 ' + new Ovn().f(j));
System.debug('4 ' + new Ovn().g(o));
System.debug('5 ' + new Ovn().h(j));
System.debug('6 ' + new Ovn().h(ids));
System.debug('7 ' + new Ovn().k(strings));
