Database.SaveResult r = Database.insert(new Account(Name = 'Acme'));
System.debug(r.isSuccess());
System.debug(r.getErrors());
System.debug(String.valueOf(r.getId()).length());
