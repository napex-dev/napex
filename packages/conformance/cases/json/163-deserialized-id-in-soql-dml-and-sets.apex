// A deserialized Id, which prints 15 characters, in a serialized Set, as a SOQL bind, in DML, as a key, in == and as text; and what it prints afterwards.
public class Holder {
  public Id i;
}
Id made(Id whole) { return (Id) JSON.deserialize('"' + whole + '"', Id.class); }
Set<Id> madeSet(Id whole) { return (Set<Id>) JSON.deserialize('["' + whole + '"]', Set<Id>.class); }
List<Id> madeList(Id whole) { return (List<Id>) JSON.deserialize('["' + whole + '"]', List<Id>.class); }
Integer len(Object o) { return String.valueOf(o).length(); }
Integer firstOf(Set<Id> ids) { for (Id each : ids) return len(each); return 0; }
void refused(String label, Exception e) { System.debug(label + ' !' + e.getTypeName() + ': ' + e.getMessage()); }
Savepoint sp = Database.setSavepoint();
Account acc = new Account(Name = 'Sb_Made');
insert acc;
Contact con = new Contact(LastName = 'Sb_Made', AccountId = acc.Id);
insert con;
Id whole = acc.Id;
Id zero = (Id) JSON.deserialize('"000000000000000AAA"', Id.class);

Set<Id> plain = madeSet(whole);
System.debug('set before ' + firstOf(plain));
System.debug('set json ' + JSON.serialize(plain).length() + ' after ' + firstOf(plain));
Set<Id> prettySet = madeSet(whole);
System.debug('set pretty ' + JSON.serializePretty(prettySet).length() + ' after ' + firstOf(prettySet));
Set<Id> inMap = madeSet(whole);
System.debug('set in map json ' + JSON.serialize(new Map<String, Object>{ 'k' => inMap }).length() + ' after ' + firstOf(inMap));
List<Id> listInMap = madeList(whole);
System.debug('list in map json ' + JSON.serialize(new Map<String, Object>{ 'k' => listInMap }).length() + ' after ' + len(listInMap[0]));
Set<Id> generated = madeSet(whole);
JSONGenerator g = JSON.createGenerator(false);
g.writeObject(generated);
System.debug('set generator ' + g.getAsString().length() + ' after ' + firstOf(generated));
List<Object> objects = new List<Object>{ made(whole) };
System.debug('objects print ' + len(objects) + ' after ' + len(objects[0]));
List<Object> objectsJson = new List<Object>{ made(whole) };
System.debug('objects json ' + JSON.serialize(objectsJson).length() + ' after ' + len(objectsJson[0]));
Set<Object> objectSet = new Set<Object>{ made(whole) };
System.debug('object set print ' + len(objectSet));
try { List<Id> zeros = new List<Id>{ zero }; System.debug('zero list print ' + zeros + ' after ' + len(zeros[0])); } catch (Exception e) { refused('zero list print', e); }
try { List<Id> zeros = new List<Id>{ zero }; System.debug('zero list json ' + JSON.serialize(zeros).length() + ' after ' + len(zeros[0])); } catch (Exception e) { refused('zero list json', e); }
try { Set<Id> zeros = new Set<Id>{ zero }; System.debug('zero set print ' + zeros + ' after ' + firstOf(zeros)); } catch (Exception e) { refused('zero set print', e); }
try { Set<Id> zeros = new Set<Id>{ zero }; System.debug('zero set json ' + JSON.serialize(zeros).length() + ' after ' + firstOf(zeros)); } catch (Exception e) { refused('zero set json', e); }
try { List<Id> zeros = (List<Id>) JSON.deserialize('["000000000000000"]', List<Id>.class); System.debug('zero read list json ' + JSON.serialize(zeros).length()); } catch (Exception e) { refused('zero read list json', e); }
try { Map<String, Id> zeros = new Map<String, Id>{ 'k' => zero }; System.debug('zero map json ' + JSON.serialize(zeros).length()); } catch (Exception e) { refused('zero map json', e); }
try { List<Id> zeros = new List<Id>{ zero }; System.debug('zero list made ' + zeros.size()); System.debug('zero list read ' + len(zeros[0])); } catch (Exception e) { refused('zero list made', e); }
try { Set<Id> zeros = new Set<Id>{ zero }; System.debug('zero set made ' + zeros.size()); System.debug('zero set read ' + firstOf(zeros)); } catch (Exception e) { refused('zero set made', e); }
try { Set<Id> zeros = (Set<Id>) JSON.deserialize('["000000000000000AAA"]', Set<Id>.class); System.debug('zero read set ' + firstOf(zeros) + ' ' + zeros + ' json ' + JSON.serialize(zeros).length()); } catch (Exception e) { refused('zero read set', e); }
Holder h = new Holder();
h.i = made(whole);
System.debug('holder print ' + len(h) + ' json ' + JSON.serialize(h).length() + ' after ' + len(h.i));

Id bound = made(whole);
System.debug('bind = ' + [SELECT COUNT() FROM Account WHERE Id = :bound] + ' after ' + len(bound));
System.debug('bind != ' + [SELECT COUNT() FROM Account WHERE Name = 'Sb_Made' AND Id != :bound]);
System.debug('bind reference ' + [SELECT COUNT() FROM Contact WHERE AccountId = :bound]);
System.debug('bind parent ' + [SELECT COUNT() FROM Contact WHERE Account.Id = :bound]);
System.debug('bind expression ' + [SELECT COUNT() FROM Account WHERE Id = :made(whole)]);
List<Id> boundList = madeList(whole);
System.debug('bind IN list ' + [SELECT COUNT() FROM Account WHERE Id IN :boundList] + ' after ' + len(boundList[0]));
Set<Id> boundSet = madeSet(whole);
System.debug('bind IN set ' + [SELECT COUNT() FROM Account WHERE Id IN :boundSet] + ' after ' + firstOf(boundSet));
System.debug('bind NOT IN ' + [SELECT COUNT() FROM Account WHERE Name = 'Sb_Made' AND Id NOT IN :boundSet]);
System.debug('bind IN values ' + [SELECT COUNT() FROM Account WHERE Id IN (:bound)]);
System.debug('dynamic bind ' + Database.query('SELECT Id FROM Account WHERE Id = :bound').size());
System.debug('dynamic text ' + Database.query('SELECT Id FROM Account WHERE Id = \'' + bound + '\'').size());
List<Id> dynamicList = madeList(whole);
System.debug('dynamic IN list ' + Database.query('SELECT Id FROM Account WHERE Id IN :dynamicList').size() + ' after ' + len(dynamicList[0]));
Set<Id> dynamicSet = madeSet(whole);
System.debug('with binds IN set ' + Database.queryWithBinds('SELECT Id FROM Account WHERE Id IN :b', new Map<String, Object>{ 'b' => dynamicSet }, AccessLevel.USER_MODE).size() + ' after ' + firstOf(dynamicSet));
List<Id> notInList = madeList(whole);
System.debug('bind NOT IN list ' + [SELECT COUNT() FROM Account WHERE Name = 'Sb_Made' AND Id NOT IN :notInList] + ' after ' + len(notInList[0]));
System.debug('with binds ' + Database.queryWithBinds('SELECT Id FROM Account WHERE Id = :b', new Map<String, Object>{ 'b' => made(whole) }, AccessLevel.USER_MODE).size());
try { System.debug('bind to a text field ' + [SELECT COUNT() FROM Account WHERE Name = :bound]); } catch (Exception e) { refused('bind to a text field', e); }
acc.Site = whole;
update acc;
System.debug('bind to text that holds 18 ' + [SELECT COUNT() FROM Account WHERE Site = :bound]);
System.debug('queried Id ' + len([SELECT Id FROM Account WHERE Id = :bound].Id) + ' == ' + ([SELECT Id FROM Account WHERE Id = :bound].Id == bound));

Account built = new Account(Id = bound, Name = 'Sb_Made2');
System.debug('constructor ' + len(built.Id) + ' == ' + (built.Id == whole));
update built;
System.debug('updated ' + [SELECT Name FROM Account WHERE Id = :whole].Name + ' record ' + len(built.Id) + ' variable ' + len(bound));
Account put = new Account(Name = 'Sb_Made3');
put.put('Id', made(whole));
System.debug('put ' + len(put.get('Id')) + ' ' + len(put.Id));
Database.SaveResult saved = Database.update(put, false);
System.debug('save result ' + saved.isSuccess() + ' ' + len(saved.getId()) + ' == ' + (saved.getId() == bound));
Contact child = new Contact(LastName = 'Sb_Child', AccountId = bound);
System.debug('reference constructor ' + len(child.AccountId));
insert child;
System.debug('reference saved ' + ([SELECT AccountId FROM Contact WHERE Id = :child.Id].AccountId == whole));
Contact later = new Contact(LastName = 'Sb_Child2');
later.AccountId = bound;
System.debug('reference assigned ' + len(later.AccountId));
later.put('AccountId', made(whole));
System.debug('reference put ' + len(later.get('AccountId')) + ' print ' + len(later) + ' json ' + JSON.serialize(later).length());
Account upserted = new Account(Id = made(whole), Name = 'Sb_Made4');
upsert upserted;
System.debug('upserted ' + [SELECT Name FROM Account WHERE Id = :whole].Name + ' ' + len(upserted.Id));
Id childId = made(child.Id);
Database.DeleteResult gone = Database.delete(childId);
System.debug('delete by Id ' + gone.isSuccess() + ' ' + len(gone.getId()) + ' left ' + [SELECT COUNT() FROM Contact WHERE Id = :childId]);
System.debug('undelete by Id ' + Database.undelete(childId).isSuccess());
List<Id> doomed = madeList(child.Id);
System.debug('delete by list ' + Database.delete(doomed)[0].isSuccess() + ' after ' + len(doomed[0]));
List<Id> restored = madeList(child.Id);
System.debug('undelete by list ' + Database.undelete(restored)[0].isSuccess() + ' after ' + len(restored[0]));
List<Id> sorted = madeList(whole);
sorted.add(whole);
sorted.sort();
System.debug('sorted ' + len(sorted[0]) + ' ' + len(sorted[1]));
List<Id> compared = madeList(whole);
System.debug('lists == ' + (compared == new List<Id>{ whole }) + ' after ' + len(compared[0]));
Id typed = made(whole);
System.debug('newSObject ' + len(typed.getSObjectType().newSObject(typed).Id));

Map<Id, Account> byId = new Map<Id, Account>([SELECT Id FROM Account WHERE Id = :whole]);
System.debug('map of records ' + byId.containsKey(bound) + ' ' + (byId.get(bound) != null) + ' remove ' + (byId.remove(bound) != null));
Map<Id, Integer> keyed = new Map<Id, Integer>{ bound => 1, whole => 2 };
System.debug('map literal ' + keyed.size() + ' get ' + keyed.get(bound) + ' ' + keyed.get(whole));
Set<Id> both = new Set<Id>{ bound, whole };
System.debug('set literal ' + both.size() + ' first ' + firstOf(both) + ' remove ' + both.remove(bound));
Set<Id> ofList = new Set<Id>(new List<Id>{ bound, whole });
System.debug('set of list ' + ofList.size() + ' first ' + firstOf(ofList) + ' containsAll ' + ofList.containsAll(new List<Id>{ whole }));
Map<String, Integer> texts = new Map<String, Integer>{ (String) whole => 1 };
System.debug('String keys ' + texts.containsKey(bound) + ' ' + texts.get(bound) + ' set ' + new Set<String>{ (String) whole }.contains(bound));
Map<Object, Integer> anyKeys = new Map<Object, Integer>{ (Object) whole => 1 };
System.debug('Object keys ' + anyKeys.containsKey(bound) + ' set ' + new Set<Object>{ (Object) whole }.contains(bound));
System.debug('equal lists ' + (new List<Id>{ bound } == new List<Id>{ whole }) + ' sets ' + (new Set<Id>{ bound } == new Set<Id>{ whole }));

String text18 = whole;
String text15 = text18.left(15);
Object anyBound = bound;
System.debug('== whole ' + (bound == whole) + ' ' + (whole == bound) + ' text18 ' + (bound == text18) + ' ' + (text18 == bound) + ' text15 ' + (bound == text15) + ' ' + (text15 == bound));
System.debug('!= whole ' + (bound != whole) + ' Object ' + (anyBound == whole) + ' ' + (anyBound == text18) + ' con ' + (bound == con.Id));
System.debug('equals text15 ' + bound.equals(text15) + ' text18 String.equals ' + text18.equals(bound));
System.assertEquals(whole, bound);
System.debug('assertEquals passes');

System.debug('cast to String ' + ((String) bound).length() + ' after ' + len(bound));
System.debug('String argument ' + String.escapeSingleQuotes(bound).length() + ' contains ' + text18.contains(bound) + ' ' + text18.endsWith(bound));
System.debug('join ' + String.join(madeList(whole), ',').length() + ' format ' + String.format('{0}', new List<Object>{ bound }).length());
String grown = 'x';
grown += bound;
System.debug('+= ' + grown.length());
Database.rollback(sp);
