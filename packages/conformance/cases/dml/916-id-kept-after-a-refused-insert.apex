// What an all-or-none failure does to an Id the row had before the call.
Account a = new Account(Name = 'Sb Kept');
insert a;
Id first = a.Id;
try { insert a; } catch (DmlException e) { System.debug(e.getMessage()); }
System.debug('kept after insert of a saved row ' + (a.Id == first));
Account fresh = new Account(Name = 'Sb Fresh');
try { insert new List<Account>{ fresh, a }; } catch (DmlException e) { System.debug(e.getMessage()); }
System.debug('fresh ' + (fresh.Id == null) + ' saved ' + (a.Id == first));
Account given = new Account(Id = first, Name = 'Sb Given');
Account bad = new Account();
try { insert new List<Account>{ given, bad }; } catch (DmlException e) { System.debug(e.getMessage()); }
System.debug('given ' + (given.Id == first) + ' bad ' + (bad.Id == null));
try { upsert new List<Account>{ a, bad }; } catch (DmlException e) { System.debug(e.getMessage()); }
System.debug('after upsert ' + (a.Id == first) + ' ' + (bad.Id == null));
