// The shape of a DML result holder: a field list<SObject> filled one record at a time, merged with addAll, handed out by a getter and cast by the caller.
public class Holder {
  public List<SObject> records = new List<SObject>();
  public List<SObject> successes = new List<SObject>();
  public List<SObject> get() { return records; }
  public Holder put(SObject record) { records.add(record); if (record.Id != null) successes.add(record); return this; }
  public Holder absorb(Holder other) { records.addAll(other.get()); return this; }
}
public class Sink {
  private List<SObject> toProcess = new List<SObject>();
  public List<SObject> process(List<SObject> raw) {
    List<SObject> list2 = new List<SObject>();
    for (SObject s : raw) { list2.add(s); }
    return list2;
  }
}
List<String> out = new List<String>();
Account a = new Account(Name = 'lt-035-a');
Account b = new Account(Name = 'lt-035-b');
insert new List<Account>{ a, b };
Holder one = new Holder().put(a);
try { List<Account> r = (List<Account>) one.get(); out.add('field filled by put ok ' + r.size()); } catch (Exception e) { out.add('field filled by put ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Account> r = (List<Account>) one.successes; out.add('successes field ok ' + r.size()); } catch (Exception e) { out.add('successes field ' + e.getTypeName() + ': ' + e.getMessage()); }
Holder two = new Holder().put(b);
Holder total = new Holder();
total.absorb(one).absorb(two);
try { List<Account> r = (List<Account>) total.get(); out.add('merged holders ok ' + r.size()); } catch (Exception e) { out.add('merged holders ' + e.getTypeName() + ': ' + e.getMessage()); }
Holder none = new Holder();
try { List<Account> r = (List<Account>) none.get(); out.add('holder never filled ok ' + r.size()); } catch (Exception e) { out.add('holder never filled ' + e.getTypeName() + ': ' + e.getMessage()); }
Holder mergedNone = new Holder().absorb(new Holder());
try { List<Account> r = (List<Account>) mergedNone.get(); out.add('merge of two empty ok ' + r.size()); } catch (Exception e) { out.add('merge of two empty ' + e.getTypeName() + ': ' + e.getMessage()); }
Holder mixed = new Holder().put(a).put(new Contact(LastName = 'c'));
try { List<Account> r = (List<Account>) mixed.get(); out.add('holder with Account and Contact ok ' + r.size()); } catch (Exception e) { out.add('holder with Account and Contact ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> queried = [SELECT Id, Name FROM Account WHERE Name LIKE 'lt-035-%' ORDER BY Name];
List<SObject> copy = new Sink().process(queried);
try { List<Account> r = (List<Account>) copy; out.add('rebuilt from a query ok ' + r.size()); } catch (Exception e) { out.add('rebuilt from a query ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> viaForeach = new List<SObject>();
for (Account q : [SELECT Id, Name FROM Account WHERE Name LIKE 'lt-035-%']) { viaForeach.add(q); }
try { List<Account> r = (List<Account>) viaForeach; out.add('foreach query then add ok ' + r.size()); } catch (Exception e) { out.add('foreach query then add ' + e.getTypeName() + ': ' + e.getMessage()); }
Map<Id, Account> byId = new Map<Id, Account>([SELECT Id, Name FROM Account WHERE Name LIKE 'lt-035-%']);
List<SObject> fromKeys = new List<SObject>();
for (Id i : byId.keySet()) { fromKeys.add(byId.get(i)); }
try { List<Account> r = (List<Account>) fromKeys; out.add('built from map values ok ' + r.size()); } catch (Exception e) { out.add('built from map values ' + e.getTypeName() + ': ' + e.getMessage()); }
Map<Id, List<SObject>> grouped = new Map<Id, List<SObject>>();
grouped.put(a.Id, new List<SObject>());
grouped.get(a.Id).add(a);
try { List<Account> r = (List<Account>) grouped.get(a.Id); out.add('list inside a map ok ' + r.size()); } catch (Exception e) { out.add('list inside a map ' + e.getTypeName() + ': ' + e.getMessage()); }
delete [SELECT Id FROM Account WHERE Name LIKE 'lt-035-%'];
for (String s : out) System.debug(s);
