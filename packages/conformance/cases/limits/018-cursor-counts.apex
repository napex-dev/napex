// The cursor counts of Limits: what getCursor, getPaginationCursor, a fetch, a failed one and a rollback count, and what they leave of the query counts.
List<String> out = new List<String>();
void counts(String at) {
    out.add(at + ' | cursors ' + Limits.getApexCursors() + ' rows ' + Limits.getApexCursorRows() + ' fetches ' + Limits.getFetchCallsOnApexCursor() + ' | pagination ' + Limits.getApexPaginationCursors() + ' rows ' + Limits.getApexPaginationCursorRows() + ' | queries ' + Limits.getQueries() + ' rows ' + Limits.getQueryRows() + ' locator ' + Limits.getQueryLocatorRows() + ' dml ' + Limits.getDmlStatements());
}
insert new List<Account>{ new Account(Name = 'lim1'), new Account(Name = 'lim2'), new Account(Name = 'lim3') };
counts('start');
Database.Cursor cur = Database.getCursor('SELECT Id FROM Account ORDER BY Name');
counts('getCursor');
cur.getNumRecords();
counts('getNumRecords');
cur.fetch(0, 2);
counts('fetch 0,2');
cur.fetch(0, 2);
counts('fetch 0,2 again');
cur.fetch(0, 0);
counts('fetch 0,0');
try { cur.fetch(2, 5); } catch (Exception e) { out.add(e.getTypeName()); }
counts('fetch past end');
try { cur.fetch(-1, 1); } catch (Exception e) { out.add(e.getTypeName()); }
counts('fetch negative');
Database.getCursor('SELECT Id FROM Account WHERE Name = \'nothing\'');
counts('empty cursor');
try { Database.getCursor('SELECT Nope__c FROM Account'); } catch (Exception e) { out.add(e.getTypeName()); }
counts('bad query');
Map<String, Object> binds = new Map<String, Object>{ 'prefix' => 'lim%' };
Database.getCursorWithBinds('SELECT Id FROM Account WHERE Name LIKE :prefix', binds, AccessLevel.USER_MODE);
counts('getCursorWithBinds');
Database.PaginationCursor pc = Database.getPaginationCursor('SELECT Id FROM Account ORDER BY Name');
counts('getPaginationCursor');
pc.fetchPage(0, 2);
counts('fetchPage 0,2');
try { pc.fetchPage(5, 1); } catch (Exception e) { out.add(e.getTypeName()); }
counts('fetchPage past end');
Database.getPaginationCursorWithBinds('SELECT Id FROM Account WHERE Name LIKE :prefix', binds, AccessLevel.USER_MODE);
counts('getPaginationCursorWithBinds');
Savepoint sp = Database.setSavepoint();
Database.Cursor later = Database.getCursor('SELECT Id FROM Account');
later.fetch(0, 1);
Database.getPaginationCursor('SELECT Id FROM Account').fetchPage(0, 1);
counts('in savepoint');
Database.rollback(sp);
counts('rolled back');
later.fetch(0, 1);
counts('fetch after rollback');
for (String s : out) System.debug(s);
