// What List.set says for an element the list's own type refuses, seen through a List<SObject>.
List<Account> accounts = new List<Account>{ new Account() };
List<SObject> records = accounts;
try { records.set(0, new Contact()); System.debug(accounts); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { records.add(0, new Contact()); System.debug(accounts); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { records.set(5, new Contact()); System.debug(accounts); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
