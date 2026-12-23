// Database.emptyRecycleBin: deleted records leave the bin for good; a record that is not in the bin, a null and an Id of no record.
List<String> out = new List<String>();
List<Account> accs = new List<Account>{ new Account(Name = 'rb1'), new Account(Name = 'rb2'), new Account(Name = 'rb3'), new Account(Name = 'rb4') };
insert accs;
Contact ct = new Contact(LastName = 'rbc', AccountId = accs[3].Id);
insert ct;
delete new List<Account>{ accs[0], accs[1], accs[3] };
Integer d0 = Limits.getDmlStatements();
Integer r0 = Limits.getDmlRows();
List<Database.EmptyRecycleBinResult> rs = Database.emptyRecycleBin(new List<SObject>{ accs[0], accs[1] });
out.add('size ' + rs.size());
for (Database.EmptyRecycleBinResult r : rs) out.add('is null ' + (r == null));
for (Database.EmptyRecycleBinResult r : rs) if (r != null) out.add('r ' + r.isSuccess() + ' ' + (r.getId() == null) + ' ' + (r.getErrors() == null ? 'null errors' : String.valueOf(r.getErrors().size())));
out.add('dml ' + (Limits.getDmlStatements() - d0));
out.add('rows ' + (Limits.getDmlRows() - r0));
out.add('rows ' + [SELECT COUNT() FROM Account WHERE Id IN :new List<Id>{ accs[0].Id, accs[1].Id } ALL ROWS]);
out.add('rows of the third ' + [SELECT COUNT() FROM Account WHERE Id = :accs[3].Id ALL ROWS]);
Database.UndeleteResult u = Database.undelete(accs[0], false);
out.add('undelete ' + u.isSuccess() + ' ' + (u.isSuccess() ? '' : u.getErrors()[0].getStatusCode() + ' ' + u.getErrors()[0].getMessage()));
// A record that is not in the recycle bin.
Database.EmptyRecycleBinResult live = Database.emptyRecycleBin(new List<SObject>{ accs[2] })[0];
out.add('live ' + live.isSuccess() + ' ' + (live.getId() == accs[2].Id) + ' ' + (live.getErrors() == null ? 'null errors' : String.valueOf(live.getErrors().size())));
if (!live.isSuccess()) out.add('live error ' + live.getErrors()[0].getStatusCode() + ' ' + live.getErrors()[0].getMessage());
// Emptied twice.
Database.EmptyRecycleBinResult twice = Database.emptyRecycleBin(new List<SObject>{ accs[0] })[0];
out.add('twice ' + twice.isSuccess());
if (!twice.isSuccess()) out.add('twice error ' + twice.getErrors()[0].getStatusCode() + ' ' + twice.getErrors()[0].getMessage());
// The other overloads: one record, Ids, one Id.
delete accs[2];
Database.EmptyRecycleBinResult one = Database.emptyRecycleBin(accs[2]);
out.add('one ' + one.isSuccess() + ' ' + (one.getId() == accs[2].Id));
List<Database.EmptyRecycleBinResult> byIds = Database.emptyRecycleBin(new List<Id>{ accs[3].Id });
out.add('by ids ' + byIds.size() + ' ' + byIds[0].isSuccess());
out.add('contact in the bin ' + [SELECT COUNT() FROM Contact WHERE Id = :ct.Id ALL ROWS]);
for (String s : out) System.debug(s);
delete [SELECT Id FROM Contact WHERE Id = :ct.Id];
