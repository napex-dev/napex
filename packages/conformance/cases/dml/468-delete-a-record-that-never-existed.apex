// A delete of a well-formed Id no record has ever had.
Account real = new Account(Name = 'real');
insert real;
Id never = Id.valueOf(String.valueOf(real.Id).substring(0, 7) + '99999999');
Database.DeleteResult[] results = Database.delete(new List<Account>{ new Account(Id = never), real }, false);
for (Database.DeleteResult r : results) {
    System.debug(r.isSuccess() + ' id ' + (r.getId() == null ? 'null' : 'set') + (r.isSuccess() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage() + ' ' + r.getErrors()[0].getFields()));
}
try { delete new Account(Id = never); System.debug('deleted'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage().replace(String.valueOf(never), '<id>')); }
