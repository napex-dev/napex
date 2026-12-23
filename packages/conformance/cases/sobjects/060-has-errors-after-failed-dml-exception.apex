Account bad = new Account();
try {
  insert bad;
} catch (DmlException e) {
  System.debug(e.getMessage());
}
System.debug(bad.hasErrors());
System.debug(bad.getErrors().size());
if (bad.getErrors().size() > 0) {
  System.debug(bad.getErrors()[0].getStatusCode());
  System.debug(bad.getErrors()[0].getMessage());
  System.debug(bad.getErrors()[0].getFields());
}
Account upd = new Account(Name = 'u');
try { update upd; } catch (DmlException e) { System.debug(e.getMessage()); }
System.debug(upd.hasErrors());
Account good = new Account(Name = 'g');
insert good;
System.debug(good.hasErrors());
