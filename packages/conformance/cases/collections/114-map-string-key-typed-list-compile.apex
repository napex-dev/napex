// new Map<String, Account>(List<Account>): the typed value form. If the org refuses it at compile time, the recording says so.
Account a = new Account(Name = 'Mkt');
insert a;
Map<String, Account> m = new Map<String, Account>(new List<Account>{ a });
System.debug('size ' + m.size() + ' ' + m.get(String.valueOf(a.Id))?.Name);
Map<String, Account> q = new Map<String, Account>([SELECT Id, Name FROM Account WHERE Name = 'Mkt']);
System.debug('query ' + q.size());
delete a;
