Account a = new Account(Name = 'x');
a.Name.addError('bad name');
System.debug(a.hasErrors());
List<Database.Error> errs = a.getErrors();
System.debug(errs.size());
System.debug(errs[0].getMessage());
System.debug(errs[0].getStatusCode());
System.debug(errs[0].getFields());
