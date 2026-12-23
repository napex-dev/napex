// JSON.serialize of the results of a save, upsert, delete and undelete, from real calls: with and without errors.
String show(Object o, List<Id> ids) {
    String s = JSON.serialize(o);
    for (Id i : ids) s = s.replace(String.valueOf(i), '<id>');
    return s;
}
Account a = new Account(Name = 'Sb248');
Database.SaveResult sr = Database.insert(a, true);
System.debug(show(sr, new List<Id>{ a.Id }));
Database.SaveResult srf = Database.insert(new Account(), false);
System.debug(show(srf, new List<Id>()));
System.debug(show(new List<Database.SaveResult>{ sr }, new List<Id>{ a.Id }));
a.Name = 'Sb248b';
Database.UpsertResult ur = Database.upsert(a, false);
System.debug(show(ur, new List<Id>{ a.Id }));
Account b = new Account(Name = 'Sb248c');
Database.UpsertResult urn = Database.upsert(b, false);
System.debug(show(urn, new List<Id>{ b.Id }));
Database.UpsertResult urf = Database.upsert(new Account(), false);
System.debug(show(urf, new List<Id>()));
Database.DeleteResult dr = Database.delete(b, true);
System.debug(show(dr, new List<Id>{ b.Id }));
Database.DeleteResult drf = Database.delete(b, false);
System.debug(show(drf, new List<Id>{ b.Id }));
Database.UndeleteResult udr = Database.undelete(b, true);
System.debug(show(udr, new List<Id>{ b.Id }));
Database.UndeleteResult udrf = Database.undelete(a, false);
System.debug(show(udrf, new List<Id>{ a.Id }));
