// A child relationship that no query fetched: on a record made in memory, on an inserted one, and on a queried one.
Account built = new Account(Name = 'Acme');
System.debug(built.Contacts == null);
List<Contact> viaBuilt = built.Contacts;
System.debug(viaBuilt == null);
insert built;
System.debug(built.Contacts == null);
Account plain = [SELECT Name FROM Account WHERE Id = :built.Id];
try {
  System.debug(plain.Contacts == null);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  for (Contact c : plain.Contacts) {
    System.debug(c);
  }
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  System.debug(plain.Contacts.size());
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Account cloned = built.clone(false, true, false, false);
System.debug(cloned.Contacts == null);
