// Database.delete of a List<Id>, without and with an AccessLevel.
List<Account> made = new List<Account>{ new Account(Name = 'A'), new Account(Name = 'B'), new Account(Name = 'C'), new Account(Name = 'D') };
insert made;
for (Database.DeleteResult r : Database.delete(new List<Id>{ made[0].Id })) System.debug('one ' + r.isSuccess() + ' ' + (r.getId() == made[0].Id));
for (Database.DeleteResult r : Database.delete(new List<Id>{ made[1].Id, made[0].Id }, false)) System.debug('partial ' + r.isSuccess() + ' ' + (r.getErrors().isEmpty() ? '' : String.valueOf(r.getErrors()[0].getStatusCode())));
for (Database.DeleteResult r : Database.delete(new List<Id>{ made[2].Id }, AccessLevel.USER_MODE)) System.debug('level ' + r.isSuccess());
try { Database.delete(new List<Id>{ made[3].Id, null }); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(new List<Id>{ null }, false); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
Set<Id> ids = new Set<Id>{ made[3].Id };
for (Database.DeleteResult r : Database.delete(new List<Id>(ids))) System.debug('set ' + r.isSuccess());
