// IN and NOT IN a null Set in brackets: other queries, other field types, and binds of other shapes (#352).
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
class Holder {
    Set<String> names;
    String[] strung;
    List<String> listed;
}
Holder held = new Holder();
Set<String> n = null;
Set<Integer> numbers = null;
Set<Date> days = null;
Set<Decimal> amounts = null;
Set<Boolean> flags = null;
Set<Account> accounts = null;
Set<Id> ids = null;
String[] texts = null;
Set<String> noSet() {
    return null;
}
List<String> noList() {
    return null;
}
try { System.debug('field of an object ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :held.names ORDER BY AccountNumber])); } catch (Exception e) { System.debug('field of an object ' + thrown(e)); }
try { System.debug('method ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :noSet() ORDER BY AccountNumber])); } catch (Exception e) { System.debug('method ' + thrown(e)); }
try { System.debug('method not ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site NOT IN :noSet() ORDER BY AccountNumber])); } catch (Exception e) { System.debug('method not ' + thrown(e)); }
try { System.debug('method list ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :noList() ORDER BY AccountNumber])); } catch (Exception e) { System.debug('method list ' + thrown(e)); }
try { System.debug('list field ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :held.listed ORDER BY AccountNumber])); } catch (Exception e) { System.debug('list field ' + thrown(e)); }
try { System.debug('array ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :texts ORDER BY AccountNumber])); } catch (Exception e) { System.debug('array ' + thrown(e)); }
try { System.debug('array field ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :held.strung ORDER BY AccountNumber])); } catch (Exception e) { System.debug('array field ' + thrown(e)); }
try { System.debug('cast to Set ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :(Set<String>) null ORDER BY AccountNumber])); } catch (Exception e) { System.debug('cast to Set ' + thrown(e)); }
try { System.debug('cast to List ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :(List<String>) null ORDER BY AccountNumber])); } catch (Exception e) { System.debug('cast to List ' + thrown(e)); }
try { System.debug('ternary ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Site IN :(n == null ? noSet() : n) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('ternary ' + thrown(e)); }
try { System.debug('not in ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND (NOT Site IN :n) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('not in ' + thrown(e)); }
try { System.debug('not not-in ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND (NOT Site NOT IN :n) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('not not-in ' + thrown(e)); }
try { System.debug('or ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND (Site IN :n OR Site = 'apple') ORDER BY AccountNumber])); } catch (Exception e) { System.debug('or ' + thrown(e)); }
try { System.debug('parent in ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Parent.Site IN :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('parent in ' + thrown(e)); }
try { System.debug('parent not in ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Parent.Site NOT IN :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('parent not in ' + thrown(e)); }
try { System.debug('semi-join ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id IN (SELECT AccountId FROM Contact WHERE LastName IN :n) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('semi-join ' + thrown(e)); }
try { System.debug('semi-join not ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id IN (SELECT AccountId FROM Contact WHERE LastName NOT IN :n) ORDER BY AccountNumber])); } catch (Exception e) { System.debug('semi-join not ' + thrown(e)); }
try { System.debug('picklist ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Industry IN :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('picklist ' + thrown(e)); }
try { System.debug('picklist not ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Industry NOT IN :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('picklist not ' + thrown(e)); }
try { System.debug('toLabel ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND toLabel(Industry) IN :n ORDER BY AccountNumber])); } catch (Exception e) { System.debug('toLabel ' + thrown(e)); }
try { System.debug('number ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND NumberOfEmployees IN :numbers ORDER BY AccountNumber])); } catch (Exception e) { System.debug('number ' + thrown(e)); }
try { System.debug('number not ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND NumberOfEmployees NOT IN :numbers ORDER BY AccountNumber])); } catch (Exception e) { System.debug('number not ' + thrown(e)); }
try { System.debug('currency ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND AnnualRevenue IN :amounts ORDER BY AccountNumber])); } catch (Exception e) { System.debug('currency ' + thrown(e)); }
try { System.debug('currency not ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND AnnualRevenue NOT IN :amounts ORDER BY AccountNumber])); } catch (Exception e) { System.debug('currency not ' + thrown(e)); }
try { System.debug('datetime ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND SystemModstamp IN :days ORDER BY AccountNumber])); } catch (Exception e) { System.debug('datetime ' + thrown(e)); }
try { System.debug('datetime not ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND SystemModstamp NOT IN :days ORDER BY AccountNumber])); } catch (Exception e) { System.debug('datetime not ' + thrown(e)); }
try { System.debug('boolean ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND IsDeleted IN :flags ORDER BY AccountNumber])); } catch (Exception e) { System.debug('boolean ' + thrown(e)); }
try { System.debug('boolean not ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND IsDeleted NOT IN :flags ORDER BY AccountNumber])); } catch (Exception e) { System.debug('boolean not ' + thrown(e)); }
try { System.debug('Set<Account> on Id ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id IN :accounts ORDER BY AccountNumber])); } catch (Exception e) { System.debug('Set<Account> on Id ' + thrown(e)); }
try { System.debug('Set<Account> on Id not ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Id NOT IN :accounts ORDER BY AccountNumber])); } catch (Exception e) { System.debug('Set<Account> on Id not ' + thrown(e)); }
try { System.debug('Set<Id> parent ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Parent.Id IN :ids ORDER BY AccountNumber])); } catch (Exception e) { System.debug('Set<Id> parent ' + thrown(e)); }
try { System.debug('Set<Id> parent not ' + keys([SELECT AccountNumber FROM Account WHERE Name = 'Sb_in' AND Parent.Id NOT IN :ids ORDER BY AccountNumber])); } catch (Exception e) { System.debug('Set<Id> parent not ' + thrown(e)); }
try { System.debug('count in ' + [SELECT COUNT() FROM Account WHERE Name = 'Sb_in' AND Site IN :n]); } catch (Exception e) { System.debug('count in ' + thrown(e)); }
try { Integer total = 0; Database.QueryLocatorIterator it = Database.getQueryLocator([SELECT Id FROM Account WHERE Name = 'Sb_in' AND Site IN :n]).iterator(); while (it.hasNext()) { it.next(); total++; } System.debug('locator in ' + total); } catch (Exception e) { System.debug('locator in ' + thrown(e)); }
try { System.debug('having in ' + [SELECT Site, COUNT(Id) total FROM Account WHERE Name = 'Sb_in' GROUP BY Site HAVING MAX(Site) IN :n].size()); } catch (Exception e) { System.debug('having in ' + thrown(e)); }
try { String sizes = ''; for (Account a : [SELECT Id, (SELECT Id FROM Contacts WHERE LastName IN :n) FROM Account WHERE Name = 'Sb_in' ORDER BY AccountNumber]) sizes += a.Contacts.size(); System.debug('child in ' + sizes); } catch (Exception e) { System.debug('child in ' + thrown(e)); }
try { System.debug('count not in ' + [SELECT COUNT() FROM Account WHERE Name = 'Sb_in' AND Site NOT IN :n]); } catch (Exception e) { System.debug('count not in ' + thrown(e)); }
try { Integer total = 0; Database.QueryLocatorIterator it = Database.getQueryLocator([SELECT Id FROM Account WHERE Name = 'Sb_in' AND Site NOT IN :n]).iterator(); while (it.hasNext()) { it.next(); total++; } System.debug('locator not in ' + total); } catch (Exception e) { System.debug('locator not in ' + thrown(e)); }
try { System.debug('having not in ' + [SELECT Site, COUNT(Id) total FROM Account WHERE Name = 'Sb_in' GROUP BY Site HAVING MAX(Site) NOT IN :n].size()); } catch (Exception e) { System.debug('having not in ' + thrown(e)); }
try { String sizes = ''; for (Account a : [SELECT Id, (SELECT Id FROM Contacts WHERE LastName NOT IN :n) FROM Account WHERE Name = 'Sb_in' ORDER BY AccountNumber]) sizes += a.Contacts.size(); System.debug('child not in ' + sizes); } catch (Exception e) { System.debug('child not in ' + thrown(e)); }
Database.rollback(sp);
