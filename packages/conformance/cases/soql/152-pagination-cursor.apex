// Database.getPaginationCursor and getPaginationCursorWithBinds: the number of records and the pages fetched by offset and size.
List<String> out = new List<String>();
insert new List<Account>{ new Account(Name = 'pag1'), new Account(Name = 'pag2'), new Account(Name = 'pag3') };
Database.PaginationCursor pc = Database.getPaginationCursor('SELECT Id, Name FROM Account ORDER BY Name');
out.add('records ' + pc.getNumRecords());
Database.CursorFetchResult page = pc.fetchPage(0, 2);
out.add('page 0,2 ' + page.getRecords().size() + ' next ' + page.getNextIndex());
for (SObject r : page.getRecords()) out.add('  ' + ((Account) r).Name);
Database.CursorFetchResult last = pc.fetchPage(2, 1);
out.add('page 2,1 ' + last.getRecords().size() + ' next ' + last.getNextIndex());
Database.CursorFetchResult whole = pc.fetchPage(0, 3);
out.add('page 0,3 ' + whole.getRecords().size() + ' next ' + whole.getNextIndex());
try { pc.fetchPage(2, 2); out.add('past the end ok'); } catch (Exception e) { out.add('past the end ' + e.getTypeName() + ' ' + e.getMessage()); }
try { pc.fetchPage(5, 1); out.add('start past the end ok'); } catch (Exception e) { out.add('start past the end ' + e.getTypeName() + ' ' + e.getMessage()); }
try { pc.fetchPage(-1, 1); out.add('negative start ok'); } catch (Exception e) { out.add('negative start ' + e.getTypeName() + ' ' + e.getMessage()); }
Map<String, Object> binds = new Map<String, Object>{ 'prefix' => 'pag%' };
Database.PaginationCursor bound = Database.getPaginationCursorWithBinds('SELECT Id, Name FROM Account WHERE Name LIKE :prefix', binds, AccessLevel.USER_MODE);
out.add('bound ' + bound.getNumRecords());
for (String s : out) System.debug(s);
