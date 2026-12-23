insert new Account(Name = 'a1');
List<SObject> sobs = [SELECT Id FROM Account];
try {
  List<Contact> cs = (List<Contact>) sobs;
  System.debug(cs.size());
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
List<SObject> dyn = Database.query('SELECT Id FROM Account');
try {
  List<Contact> cs = (List<Contact>) dyn;
  System.debug(cs.size());
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
