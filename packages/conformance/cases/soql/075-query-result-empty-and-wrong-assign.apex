List<SObject> empty = [SELECT Id FROM Account WHERE Name = 'none'];
List<Account> accs = (List<Account>) empty;
System.debug(accs.size());
try {
  List<Contact> cs = (List<Contact>) empty;
  System.debug('cast ok ' + cs.size());
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
List<SObject> dyn = Database.query('SELECT Id FROM Account WHERE Name = \'none\'');
try {
  List<Contact> cs = (List<Contact>) dyn;
  System.debug('cast ok ' + cs.size());
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
List<Object> objs = (List<Object>) [SELECT Id FROM Account];
System.debug(objs.size());
