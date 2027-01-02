// IN a null List under NOT and OR, in semi-joins, child subqueries, counts, locators, cursors, HAVING, a parent path and other field types (#352).
Savepoint sp = Database.setSavepoint();
Account top = new Account(Name = 'Sb_top', Site = 'top');
insert top;
List<String> sites = new List<String>{ 'apple', 'banana', null, 'null' };
List<Account> made = new List<Account>();
for (Integer i = 0; i < sites.size(); i++) made.add(new Account(Name = 'Sb_in', Site = sites[i], AccountNumber = String.valueOf(i + 1), ParentId = i == 0 ? top.Id : null));
insert made;
String keys(List<SObject> rows) {
    String found = '';
    for (SObject row : rows) found += (String) row.get('AccountNumber');
    return '{' + found + '}';
}

String thrown(Exception e) {
    return e.getTypeName() + ': ' + e.getMessage();
}

Contact person = new Contact(LastName = 'apple', AccountId = made[0].Id);
insert person;
List<String> n = null;
List<Id> ids = null;
List<Integer> numbers = null;
List<Date> days = null;
List<Decimal> amounts = null;
List<Boolean> flags = null;
try { System.debug('not in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND (NOT Site IN :n) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('not in brackets ' + thrown(e)); }
try { System.debug('not in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND (NOT Site IN :n) ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('not in query ' + thrown(e)); }
try { System.debug('not not-in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND (NOT Site NOT IN :n) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('not not-in brackets ' + thrown(e)); }
try { System.debug('not not-in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND (NOT Site NOT IN :n) ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('not not-in query ' + thrown(e)); }
try { System.debug('not not brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND (NOT (NOT Site IN :n)) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('not not brackets ' + thrown(e)); }
try { System.debug('not not query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND (NOT (NOT Site IN :n)) ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('not not query ' + thrown(e)); }
try { System.debug('or in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND (Site IN :n OR Site = 'apple') ORDER BY AccountNumber])); } catch (Exception e) { System.debug('or in brackets ' + thrown(e)); }
try { System.debug('or in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND (Site IN :n OR Site = \'apple\') ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('or in query ' + thrown(e)); }
try { System.debug('or not in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND (Site NOT IN :n OR Site = 'apple') ORDER BY AccountNumber])); } catch (Exception e) { System.debug('or not in brackets ' + thrown(e)); }
try { System.debug('or not in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND (Site NOT IN :n OR Site = \'apple\') ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('or not in query ' + thrown(e)); }
try { System.debug('not or brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND (NOT (Site IN :n OR Site = 'apple')) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('not or brackets ' + thrown(e)); }
try { System.debug('not or query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND (NOT (Site IN :n OR Site = \'apple\')) ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('not or query ' + thrown(e)); }
try { System.debug('not and brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND (NOT (Site IN :n AND Site = 'apple')) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('not and brackets ' + thrown(e)); }
try { System.debug('not and query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND (NOT (Site IN :n AND Site = \'apple\')) ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('not and query ' + thrown(e)); }
try { System.debug('parent in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Parent.Site IN :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('parent in brackets ' + thrown(e)); }
try { System.debug('parent in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Parent.Site IN :n ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('parent in query ' + thrown(e)); }
try { System.debug('parent not in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Parent.Site NOT IN :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('parent not in brackets ' + thrown(e)); }
try { System.debug('parent not in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Parent.Site NOT IN :n ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('parent not in query ' + thrown(e)); }
try { System.debug('semi-join bind brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id IN (SELECT AccountId FROM Contact WHERE LastName IN :n) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('semi-join bind brackets ' + thrown(e)); }
try { System.debug('semi-join bind query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id IN (SELECT AccountId FROM Contact WHERE LastName IN :n) ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('semi-join bind query ' + thrown(e)); }
try { System.debug('semi-join bind not brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id IN (SELECT AccountId FROM Contact WHERE LastName NOT IN :n) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('semi-join bind not brackets ' + thrown(e)); }
try { System.debug('semi-join bind not query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id IN (SELECT AccountId FROM Contact WHERE LastName NOT IN :n) ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('semi-join bind not query ' + thrown(e)); }
try { System.debug('anti-join bind brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id NOT IN (SELECT AccountId FROM Contact WHERE LastName IN :n) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('anti-join bind brackets ' + thrown(e)); }
try { System.debug('anti-join bind query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Id NOT IN (SELECT AccountId FROM Contact WHERE LastName IN :n) ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('anti-join bind query ' + thrown(e)); }
try { System.debug('toLabel in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND toLabel(Industry) IN :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('toLabel in brackets ' + thrown(e)); }
try { System.debug('toLabel in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND toLabel(Industry) IN :n ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('toLabel in query ' + thrown(e)); }
try { System.debug('toLabel not in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND toLabel(Industry) NOT IN :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('toLabel not in brackets ' + thrown(e)); }
try { System.debug('toLabel not in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND toLabel(Industry) NOT IN :n ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('toLabel not in query ' + thrown(e)); }
try { System.debug('picklist in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Industry IN :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('picklist in brackets ' + thrown(e)); }
try { System.debug('picklist in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Industry IN :n ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('picklist in query ' + thrown(e)); }
try { System.debug('picklist not in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Industry NOT IN :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('picklist not in brackets ' + thrown(e)); }
try { System.debug('picklist not in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Industry NOT IN :n ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('picklist not in query ' + thrown(e)); }
try { System.debug('number in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND NumberOfEmployees IN :numbers ORDER BY AccountNumber])); } catch (Exception e) { System.debug('number in brackets ' + thrown(e)); }
try { System.debug('number in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND NumberOfEmployees IN :numbers ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('number in query ' + thrown(e)); }
try { System.debug('number not in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND NumberOfEmployees NOT IN :numbers ORDER BY AccountNumber])); } catch (Exception e) { System.debug('number not in brackets ' + thrown(e)); }
try { System.debug('number not in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND NumberOfEmployees NOT IN :numbers ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('number not in query ' + thrown(e)); }
try { System.debug('currency in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND AnnualRevenue IN :amounts ORDER BY AccountNumber])); } catch (Exception e) { System.debug('currency in brackets ' + thrown(e)); }
try { System.debug('currency in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND AnnualRevenue IN :amounts ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('currency in query ' + thrown(e)); }
try { System.debug('currency not in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND AnnualRevenue NOT IN :amounts ORDER BY AccountNumber])); } catch (Exception e) { System.debug('currency not in brackets ' + thrown(e)); }
try { System.debug('currency not in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND AnnualRevenue NOT IN :amounts ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('currency not in query ' + thrown(e)); }
try { System.debug('datetime in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND SystemModstamp IN :days ORDER BY AccountNumber])); } catch (Exception e) { System.debug('datetime in brackets ' + thrown(e)); }
try { System.debug('datetime in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND SystemModstamp IN :days ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('datetime in query ' + thrown(e)); }
try { System.debug('datetime not in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND SystemModstamp NOT IN :days ORDER BY AccountNumber])); } catch (Exception e) { System.debug('datetime not in brackets ' + thrown(e)); }
try { System.debug('datetime not in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND SystemModstamp NOT IN :days ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('datetime not in query ' + thrown(e)); }
try { System.debug('boolean in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND IsDeleted IN :flags ORDER BY AccountNumber])); } catch (Exception e) { System.debug('boolean in brackets ' + thrown(e)); }
try { System.debug('boolean in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND IsDeleted IN :flags ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('boolean in query ' + thrown(e)); }
try { System.debug('boolean not in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND IsDeleted NOT IN :flags ORDER BY AccountNumber])); } catch (Exception e) { System.debug('boolean not in brackets ' + thrown(e)); }
try { System.debug('boolean not in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND IsDeleted NOT IN :flags ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('boolean not in query ' + thrown(e)); }
try { System.debug('parent id in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Parent.Id IN :ids ORDER BY AccountNumber])); } catch (Exception e) { System.debug('parent id in brackets ' + thrown(e)); }
try { System.debug('parent id in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Parent.Id IN :ids ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('parent id in query ' + thrown(e)); }
try { System.debug('parent id not in brackets ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Parent.Id NOT IN :ids ORDER BY AccountNumber])); } catch (Exception e) { System.debug('parent id not in brackets ' + thrown(e)); }
try { System.debug('parent id not in query ' + keys(Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Parent.Id NOT IN :ids ORDER BY AccountNumber'))); } catch (Exception e) { System.debug('parent id not in query ' + thrown(e)); }
try { System.debug('no other condition in ' + [SELECT COUNT() FROM Account WHERE Site IN :n] + ' not in ' + [SELECT COUNT() FROM Account WHERE Site NOT IN :n] + ' all ' + [SELECT COUNT() FROM Account]); } catch (Exception e) { System.debug('no other condition ' + thrown(e)); }
try { String sizes = ''; for (Account a : [SELECT Id, (SELECT Id FROM Contacts WHERE LastName IN :n) FROM Account WHERE Name = 'Sb_in' ORDER BY AccountNumber]) sizes += a.Contacts.size(); System.debug('child subquery ' + sizes); } catch (Exception e) { System.debug('child subquery ' + thrown(e)); }
try { String sizes = ''; for (Account a : [SELECT Id, (SELECT Id FROM Contacts WHERE LastName NOT IN :n) FROM Account WHERE Name = 'Sb_in' ORDER BY AccountNumber]) sizes += a.Contacts.size(); System.debug('child subquery not in ' + sizes); } catch (Exception e) { System.debug('child subquery not in ' + thrown(e)); }
try { System.debug('count in ' + [SELECT COUNT() FROM Account WHERE Name = 'Sb_in' AND Site IN :n]); } catch (Exception e) { System.debug('count in ' + thrown(e)); }
try { System.debug('countQuery in ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name = \'Sb_in\' AND Site IN :n')); } catch (Exception e) { System.debug('countQuery in ' + thrown(e)); }
try { System.debug('countQueryWithBinds in ' + Database.countQueryWithBinds('SELECT COUNT() FROM Account WHERE Name = \'Sb_in\' AND Site IN :n', new Map<String, Object>{ 'n' => n }, AccessLevel.USER_MODE)); } catch (Exception e) { System.debug('countQueryWithBinds in ' + thrown(e)); }
try { System.debug('locator in ' + Database.getQueryLocator('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site IN :n').getQuery()); Integer rows = 0; Iterator<SObject> it = Database.getQueryLocator('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site IN :n').iterator(); while (it.hasNext()) { it.next(); rows++; } System.debug('locator in rows ' + rows); } catch (Exception e) { System.debug('locator in ' + thrown(e)); }
try { Integer rows = 0; Database.QueryLocatorIterator it = Database.getQueryLocator([SELECT Id FROM Account WHERE Name = 'Sb_in' AND Site IN :n]).iterator(); while (it.hasNext()) { it.next(); rows++; } System.debug('locator brackets in rows ' + rows); } catch (Exception e) { System.debug('locator brackets in ' + thrown(e)); }
try { System.debug('cursor in ' + Database.getCursor('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site IN :n').getNumRecords()); } catch (Exception e) { System.debug('cursor in ' + thrown(e)); }
try { System.debug('cursorWithBinds in ' + Database.getCursorWithBinds('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site IN :n', new Map<String, Object>{ 'n' => n }, AccessLevel.USER_MODE).getNumRecords()); } catch (Exception e) { System.debug('cursorWithBinds in ' + thrown(e)); }
try { System.debug('having in ' + [SELECT Site, COUNT(Id) total FROM Account WHERE Name = 'Sb_in' GROUP BY Site HAVING MAX(Site) IN :n].size()); } catch (Exception e) { System.debug('having in ' + thrown(e)); }
try { System.debug('having query in ' + Database.query('SELECT Site, COUNT(Id) total FROM Account WHERE Name = \'Sb_in\' GROUP BY Site HAVING MAX(Site) IN :n').size()); } catch (Exception e) { System.debug('having query in ' + thrown(e)); }
try { System.debug('count not in ' + [SELECT COUNT() FROM Account WHERE Name = 'Sb_in' AND Site NOT IN :n]); } catch (Exception e) { System.debug('count not in ' + thrown(e)); }
try { System.debug('countQuery not in ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :n')); } catch (Exception e) { System.debug('countQuery not in ' + thrown(e)); }
try { System.debug('countQueryWithBinds not in ' + Database.countQueryWithBinds('SELECT COUNT() FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :n', new Map<String, Object>{ 'n' => n }, AccessLevel.USER_MODE)); } catch (Exception e) { System.debug('countQueryWithBinds not in ' + thrown(e)); }
try { System.debug('locator not in ' + Database.getQueryLocator('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :n').getQuery()); Integer rows = 0; Iterator<SObject> it = Database.getQueryLocator('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :n').iterator(); while (it.hasNext()) { it.next(); rows++; } System.debug('locator not in rows ' + rows); } catch (Exception e) { System.debug('locator not in ' + thrown(e)); }
try { Integer rows = 0; Database.QueryLocatorIterator it = Database.getQueryLocator([SELECT Id FROM Account WHERE Name = 'Sb_in' AND Site NOT IN :n]).iterator(); while (it.hasNext()) { it.next(); rows++; } System.debug('locator brackets not in rows ' + rows); } catch (Exception e) { System.debug('locator brackets not in ' + thrown(e)); }
try { System.debug('cursor not in ' + Database.getCursor('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :n').getNumRecords()); } catch (Exception e) { System.debug('cursor not in ' + thrown(e)); }
try { System.debug('cursorWithBinds not in ' + Database.getCursorWithBinds('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND Site NOT IN :n', new Map<String, Object>{ 'n' => n }, AccessLevel.USER_MODE).getNumRecords()); } catch (Exception e) { System.debug('cursorWithBinds not in ' + thrown(e)); }
try { System.debug('having not in ' + [SELECT Site, COUNT(Id) total FROM Account WHERE Name = 'Sb_in' GROUP BY Site HAVING MAX(Site) NOT IN :n].size()); } catch (Exception e) { System.debug('having not in ' + thrown(e)); }
try { System.debug('having query not in ' + Database.query('SELECT Site, COUNT(Id) total FROM Account WHERE Name = \'Sb_in\' GROUP BY Site HAVING MAX(Site) NOT IN :n').size()); } catch (Exception e) { System.debug('having query not in ' + thrown(e)); }
Database.rollback(sp);
