Account tooLong = new Account(Name = 'x'.repeat(300));
try { insert tooLong; } catch (DmlException e) { System.debug(e.getMessage()); }
System.debug(tooLong.hasErrors());
for (Database.Error e : tooLong.getErrors()) { System.debug(e.getStatusCode() + ' ' + e.getMessage() + ' ' + e.getFields()); }
Account ok = new Account(Name = 'ok');
Account bad = new Account();
try { insert new List<Account>{ ok, bad }; } catch (DmlException e) { System.debug(e.getMessage()); }
System.debug(ok.hasErrors());
System.debug(bad.hasErrors());
Account withId = new Account(Name = 'w');
insert withId;
Contact noLast = new Contact();
try { insert noLast; } catch (DmlException e) { System.debug(e.getMessage()); }
System.debug(noLast.hasErrors());
for (Database.Error e : noLast.getErrors()) { System.debug(e.getStatusCode() + ' ' + e.getMessage() + ' ' + e.getFields()); }
Account del = new Account(Name = 'd');
try { delete del; } catch (Exception e) { System.debug(e.getTypeName()); }
System.debug(del.hasErrors());
