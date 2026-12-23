Account a = new Account(Name = 'x');
try { a.Name.addError((String) null); System.debug('null ok ' + a.hasErrors() + ' ' + a.getErrors().size()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
Account b = new Account(Name = 'x');
b.Name.addError('one');
b.Name.addError('two');
b.Industry.addError('three', false);
System.debug(b.getErrors().size());
for (Database.Error e : b.getErrors()) { System.debug(e.getMessage() + ' ' + e.getFields()); }
b.addError('rec');
System.debug(b.getErrors().size());
for (Database.Error e : b.getErrors()) { System.debug(e.getMessage() + ' ' + e.getFields()); }
Contact c = new Contact(LastName = 'x');
c.addError(Contact.LastName, 'via token');
System.debug(c.getErrors().size());
