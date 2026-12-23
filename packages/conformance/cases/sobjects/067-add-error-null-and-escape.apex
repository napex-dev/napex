Account a = new Account(Name = 'x');
try { a.addError((String) null); System.debug('null ok ' + a.hasErrors() + ' ' + a.getErrors().size()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
Account b = new Account(Name = 'x');
b.addError('<b>hi</b>', false);
System.debug(b.getErrors()[0].getMessage());
Account c = new Account(Name = 'x');
c.addError(new DmlException('exc msg'));
System.debug(c.hasErrors());
System.debug(c.getErrors()[0].getMessage());
