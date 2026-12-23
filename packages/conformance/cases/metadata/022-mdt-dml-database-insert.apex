Sb_Setting__mdt s = new Sb_Setting__mdt(DeveloperName = 'D5');
Database.SaveResult r = Database.insert(s, false);
System.debug(r.isSuccess() + ':' + r.getErrors());
