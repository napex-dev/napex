// Database.undelete with an AccessLevel: the records come back, as Database.undelete without one.
List<String> out = new List<String>();
List<Account> accs = new List<Account>{ new Account(Name = 'ua1'), new Account(Name = 'ua2'), new Account(Name = 'ua3') };
insert accs;
delete accs;
List<Database.UndeleteResult> a = Database.undelete(new List<SObject>{ accs[0] }, true, AccessLevel.USER_MODE);
out.add('user mode ' + a.size() + ' ' + a[0].isSuccess() + ' ' + (a[0].getId() == accs[0].Id));
List<Database.UndeleteResult> b = Database.undelete(new List<SObject>{ accs[1] }, false, AccessLevel.USER_MODE);
out.add('user mode, not all or none ' + b[0].isSuccess());
Database.UndeleteResult c = Database.undelete(accs[2], true, AccessLevel.USER_MODE);
out.add('one ' + c.isSuccess());
out.add('live ' + [SELECT COUNT() FROM Account WHERE Id IN :accs]);
List<Database.UndeleteResult> d = Database.undelete(new List<SObject>{ accs[0] }, false, AccessLevel.USER_MODE);
out.add('not in the bin ' + d[0].isSuccess() + ' ' + d[0].getErrors()[0].getStatusCode() + ' ' + d[0].getErrors()[0].getMessage());
try { Database.undelete(new List<SObject>{ accs[0] }, true, AccessLevel.USER_MODE); out.add('all or none ok'); } catch (DmlException e) { out.add('all or none ' + e.getMessage()); }
for (String s : out) System.debug(s);
delete accs;
