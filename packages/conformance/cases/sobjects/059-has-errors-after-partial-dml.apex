Account good = new Account(Name = 'good');
Account bad = new Account();
List<Database.SaveResult> res = Database.insert(new List<Account>{ good, bad }, false);
System.debug(res[0].isSuccess());
System.debug(res[1].isSuccess());
System.debug(good.hasErrors());
System.debug(good.getErrors().size());
System.debug(bad.hasErrors());
System.debug(bad.getErrors().size());
if (bad.getErrors().size() > 0) {
  System.debug(bad.getErrors()[0].getStatusCode());
  System.debug(bad.getErrors()[0].getMessage());
  System.debug(bad.getErrors()[0].getFields());
}
