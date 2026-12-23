Account a = new Account(Name = 'x');
a.addError('first');
a.Name.addError('second');
System.debug(a.getErrors().size());
for (Database.Error e : a.getErrors()) {
  System.debug(e.getMessage() + ' ' + e.getFields());
}
