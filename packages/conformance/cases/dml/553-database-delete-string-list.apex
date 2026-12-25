// Database.delete of a List<String>.
Account a = new Account(Name = 'A');
insert a;
List<String> ids = new List<String>{ a.Id };
try {
    for (Database.DeleteResult r : Database.delete(ids)) System.debug('deleted ' + r.isSuccess());
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
