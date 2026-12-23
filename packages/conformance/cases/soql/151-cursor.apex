// Database.getCursor and getCursorWithBinds: the number of records, fetch by position and count, and what a fetch past the end or with a bad count says.
List<String> out = new List<String>();
insert new List<Account>{ new Account(Name = 'cur1'), new Account(Name = 'cur2'), new Account(Name = 'cur3') };
Database.Cursor cur = Database.getCursor('SELECT Id, Name FROM Account ORDER BY Name');
out.add('records ' + cur.getNumRecords());
List<Account> first = cur.fetch(0, 2);
out.add('fetch 0,2 ' + first.size() + ' ' + first[0].Name + ' ' + first[1].Name);
List<Account> rest = cur.fetch(2, 1);
out.add('fetch 2,1 ' + rest.size() + ' ' + rest[0].Name);
out.add('fetch again ' + cur.fetch(0, 3).size());
try { cur.fetch(2, 5); out.add('past the end ok'); } catch (Exception e) { out.add('past the end ' + e.getTypeName() + ' ' + e.getMessage()); }
try { cur.fetch(5, 1); out.add('start past the end ok'); } catch (Exception e) { out.add('start past the end ' + e.getTypeName() + ' ' + e.getMessage()); }
try { cur.fetch(-1, 1); out.add('negative start ok'); } catch (Exception e) { out.add('negative start ' + e.getTypeName() + ' ' + e.getMessage()); }
try { cur.fetch(0, 0); out.add('zero count ok'); } catch (Exception e) { out.add('zero count ' + e.getTypeName() + ' ' + e.getMessage()); }
try { cur.fetch(0, -1); out.add('negative count ok'); } catch (Exception e) { out.add('negative count ' + e.getTypeName() + ' ' + e.getMessage()); }
Database.Cursor none = Database.getCursor('SELECT Id FROM Account WHERE Name = \'nothing\'');
out.add('empty cursor ' + none.getNumRecords());
Map<String, Object> binds = new Map<String, Object>{ 'prefix' => 'cur%' };
Database.Cursor bound = Database.getCursorWithBinds('SELECT Id, Name FROM Account WHERE Name LIKE :prefix', binds, AccessLevel.USER_MODE);
out.add('bound ' + bound.getNumRecords());
try { Database.getCursorWithBinds('SELECT Id FROM Account WHERE Name = :missing', binds, AccessLevel.USER_MODE); out.add('missing bind ok'); } catch (Exception e) { out.add('missing bind ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
