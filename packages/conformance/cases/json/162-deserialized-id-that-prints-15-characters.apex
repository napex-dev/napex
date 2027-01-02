// How an Id that JSON.deserialize made from 18 characters, and that prints 15, behaves when compared, used as a key, assigned, passed on, serialized and iterated.
public class Holder {
  public Id i;
}
Integer lengthOfParam(Id p) { return String.valueOf(p).length(); }
String text = '001000000000001AAA';
Id normal = text;
Id root = (Id) JSON.deserialize('"' + text + '"', Id.class);
Map<String, Id> m = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
List<Id> l = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
Set<Id> st = (Set<Id>) JSON.deserialize('["' + text + '"]', Set<Id>.class);
Map<Id, Integer> keyed = (Map<Id, Integer>) JSON.deserialize('{"' + text + '":1}', Map<Id, Integer>.class);
System.debug('normal ' + normal + ' ' + String.valueOf(normal).length());
for (String source : new List<String>{ 'root', 'map', 'list' }) {
  Object o = source == 'root' ? (Object) root : source == 'map' ? (Object) m.get('k') : (Object) l[0];
  System.debug(source + ' object valueOf ' + String.valueOf(o) + ' concat ' + ('' + o));
}
System.debug('root direct valueOf ' + String.valueOf(root) + ' concat ' + ('' + root));
System.debug('map direct valueOf ' + String.valueOf(m.get('k')) + ' concat ' + ('' + m.get('k')));
System.debug('list direct valueOf ' + String.valueOf(l[0]) + ' concat ' + ('' + l[0]));
System.debug('root == ' + (root == normal) + ' equals ' + root.equals(normal) + ' ==String ' + (root == text) + ' equalsString ' + root.equals(text) + ' !=  ' + (root != normal));
System.debug('map == ' + (m.get('k') == normal) + ' equals ' + m.get('k').equals(normal) + ' ==String ' + (m.get('k') == text) + ' equalsString ' + m.get('k').equals(text));
System.debug('list == ' + (l[0] == normal) + ' equals ' + l[0].equals(normal) + ' ==String ' + (l[0] == text) + ' equalsString ' + l[0].equals(text));
System.debug('reversed ' + (normal == root) + ' ' + normal.equals(l[0]) + ' hash ' + (System.hashCode(root) == System.hashCode(normal)) + ' object ' + ((Object) root == (Object) normal) + ' short ' + (root == (Id) '001000000000001'));
Map<Id, String> byId = new Map<Id, String>{ normal => 'found' };
Set<Id> ids = new Set<Id>{ normal };
System.debug('get ' + byId.get(root) + ' ' + byId.get(m.get('k')) + ' ' + byId.get(l[0]) + ' containsKey ' + byId.containsKey(root));
System.debug('contains ' + ids.contains(root) + ' ' + ids.contains(m.get('k')) + ' ' + ids.contains(l[0]) + ' list ' + new List<Id>{ normal }.contains(root) + ' ' + new List<Id>{ normal }.indexOf(root));
Map<Id, String> put = new Map<Id, String>();
put.put(root, 'r');
put.put(normal, 'n');
System.debug('put ' + put.size() + ' ' + put + ' get ' + put.get(root));
Set<Id> added = new Set<Id>{ root };
added.add(normal);
System.debug('set add ' + added.size() + ' ' + added);
System.debug('deserialized set ' + st.contains(normal) + ' map ' + keyed.get(normal));
for (String source : new List<String>{ 'root', 'map', 'list' }) {
  Holder h = new Holder();
  List<Id> fresh = new List<Id>();
  Account acc = new Account();
  Integer passed;
  String s;
  Id local;
  if (source == 'root') { h.i = root; passed = lengthOfParam(root); fresh.add(root); s = root; acc.Id = root; local = root; }
  else if (source == 'map') { h.i = m.get('k'); passed = lengthOfParam(m.get('k')); fresh.add(m.get('k')); s = m.get('k'); acc.Id = m.get('k'); local = m.get('k'); }
  else { h.i = l[0]; passed = lengthOfParam(l[0]); fresh.add(l[0]); s = l[0]; acc.Id = l[0]; local = l[0]; }
  System.debug(source + ' field ' + String.valueOf(h.i).length() + ' param ' + passed + ' list ' + fresh + ' element ' + String.valueOf(fresh[0]) + ' string ' + s + ' ' + s.length() + ' acc ' + acc.Id + ' ' + String.valueOf(acc.Id) + ' local ' + String.valueOf(local).length());
}
System.debug('to15 ' + root.to15() + ' ' + m.get('k').to15() + ' ' + l[0].to15());
System.debug('type ' + root.getSObjectType() + ' ' + m.get('k').getSObjectType() + ' ' + l[0].getSObjectType());
System.debug('json root ' + JSON.serialize(root) + ' list ' + JSON.serialize(l) + ' map ' + JSON.serialize(m) + ' set ' + JSON.serialize(st) + ' keyed ' + JSON.serialize(keyed));
System.debug('valueOf list ' + String.valueOf(l) + ' set ' + String.valueOf(st) + ' map ' + String.valueOf(m) + ' keyed ' + String.valueOf(keyed));
System.debug('concat list ' + l + ' set ' + st + ' map ' + m + ' keyed ' + keyed);
for (Id each : l) System.debug('for list ' + each + ' ' + String.valueOf(each).length());
for (Id each : st) System.debug('for set ' + each + ' ' + String.valueOf(each).length());
for (Id each : keyed.keySet()) System.debug('for keys ' + each + ' ' + String.valueOf(each).length());
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  
  System.debug('root direct ' + String.valueOf(v).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  Id x = v;
  System.debug('root declared ' + String.valueOf(x).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  Id x; x = v;
  System.debug('root assigned ' + String.valueOf(x).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  Object x = v;
  System.debug('root object ' + String.valueOf(x).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  Holder h = new Holder(); h.i = v;
  System.debug('root field ' + String.valueOf(h.i).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  
  System.debug('root param ' + lengthOfParam(v));
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  List<Id> x = new List<Id>(); x.add(v);
  System.debug('root add ' + String.valueOf(x[0]).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  List<Id> x = new List<Id>{ v };
  System.debug('root literal ' + String.valueOf(x[0]).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  Set<Id> x = new Set<Id>{ v };
  System.debug('root set ' + String.valueOf(new List<Id>(x)[0]).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  Map<String, Id> x = new Map<String, Id>{ 'a' => v };
  System.debug('root value ' + String.valueOf(x.get('a')).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  String x = v;
  System.debug('root string ' + String.valueOf(x).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  Account x = new Account(); x.Id = v;
  System.debug('root sobject ' + String.valueOf(x.Id).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  String s = v;
  System.debug('root after string ' + String.valueOf(v).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  List<Id> x = new List<Id>(); x.add(v);
  System.debug('root after add ' + String.valueOf(v).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  Set<Id> x = new Set<Id>{ v };
  System.debug('root after set ' + String.valueOf(v).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  Boolean b = v == normal;
  System.debug('root after equals ' + String.valueOf(v).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  String s = String.valueOf(v);
  System.debug('root after valueOf ' + String.valueOf(v).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  System.debug(v);
  System.debug('root after debug ' + String.valueOf(v).length());
}
if (true) {
  Id v = (Id) JSON.deserialize('"' + text + '"', Id.class);
  String s = JSON.serialize(v);
  System.debug('root after json ' + String.valueOf(v).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  
  System.debug('map direct ' + String.valueOf(c.get('k')).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  Id x = c.get('k');
  System.debug('map declared ' + String.valueOf(x).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  Id x; x = c.get('k');
  System.debug('map assigned ' + String.valueOf(x).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  Object x = c.get('k');
  System.debug('map object ' + String.valueOf(x).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  Holder h = new Holder(); h.i = c.get('k');
  System.debug('map field ' + String.valueOf(h.i).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  
  System.debug('map param ' + lengthOfParam(c.get('k')));
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  List<Id> x = new List<Id>(); x.add(c.get('k'));
  System.debug('map add ' + String.valueOf(x[0]).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  List<Id> x = new List<Id>{ c.get('k') };
  System.debug('map literal ' + String.valueOf(x[0]).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  Set<Id> x = new Set<Id>{ c.get('k') };
  System.debug('map set ' + String.valueOf(new List<Id>(x)[0]).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  Map<String, Id> x = new Map<String, Id>{ 'a' => c.get('k') };
  System.debug('map value ' + String.valueOf(x.get('a')).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  String x = c.get('k');
  System.debug('map string ' + String.valueOf(x).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  Account x = new Account(); x.Id = c.get('k');
  System.debug('map sobject ' + String.valueOf(x.Id).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  String s = c.get('k');
  System.debug('map after string ' + String.valueOf(c.get('k')).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  List<Id> x = new List<Id>(); x.add(c.get('k'));
  System.debug('map after add ' + String.valueOf(c.get('k')).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  Set<Id> x = new Set<Id>{ c.get('k') };
  System.debug('map after set ' + String.valueOf(c.get('k')).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  Boolean b = c.get('k') == normal;
  System.debug('map after equals ' + String.valueOf(c.get('k')).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  String s = String.valueOf(c.get('k'));
  System.debug('map after valueOf ' + String.valueOf(c.get('k')).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  System.debug(c.get('k'));
  System.debug('map after debug ' + String.valueOf(c.get('k')).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  
  System.debug('map values ' + String.valueOf(c.values()[0]).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  String s = String.valueOf(c);
  System.debug('map after printing map ' + String.valueOf(c.get('k')).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  String s = JSON.serialize(c);
  System.debug('map after json map ' + String.valueOf(c.get('k')).length());
}
if (true) {
  Map<String, Id> c = (Map<String, Id>) JSON.deserialize('{"k":"' + text + '"}', Map<String, Id>.class);
  List<Id> d = c.values();
  System.debug('map after values ' + String.valueOf(c.get('k')).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  
  System.debug('list direct ' + String.valueOf(c[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  Id x = c[0];
  System.debug('list declared ' + String.valueOf(x).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  Id x; x = c[0];
  System.debug('list assigned ' + String.valueOf(x).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  Object x = c[0];
  System.debug('list object ' + String.valueOf(x).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  Holder h = new Holder(); h.i = c[0];
  System.debug('list field ' + String.valueOf(h.i).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  
  System.debug('list param ' + lengthOfParam(c[0]));
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  List<Id> x = new List<Id>(); x.add(c[0]);
  System.debug('list add ' + String.valueOf(x[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  List<Id> x = new List<Id>{ c[0] };
  System.debug('list literal ' + String.valueOf(x[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  Set<Id> x = new Set<Id>{ c[0] };
  System.debug('list set ' + String.valueOf(new List<Id>(x)[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  Map<String, Id> x = new Map<String, Id>{ 'a' => c[0] };
  System.debug('list value ' + String.valueOf(x.get('a')).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  String x = c[0];
  System.debug('list string ' + String.valueOf(x).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  Account x = new Account(); x.Id = c[0];
  System.debug('list sobject ' + String.valueOf(x.Id).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  String s = c[0];
  System.debug('list after string ' + String.valueOf(c[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  List<Id> x = new List<Id>(); x.add(c[0]);
  System.debug('list after add ' + String.valueOf(c[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  Set<Id> x = new Set<Id>{ c[0] };
  System.debug('list after set ' + String.valueOf(c[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  Boolean b = c[0] == normal;
  System.debug('list after equals ' + String.valueOf(c[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  String s = String.valueOf(c[0]);
  System.debug('list after valueOf ' + String.valueOf(c[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  System.debug(c[0]);
  System.debug('list after debug ' + String.valueOf(c[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  
  System.debug('list get ' + String.valueOf(c.get(0)).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  String x; for (Id each : c) x = String.valueOf(each);
  System.debug('list for ' + String.valueOf(x).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  Integer n = 0; Id x = c[n];
  System.debug('list indexed ' + String.valueOf(x).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  
  System.debug('list clone ' + String.valueOf(c.clone()[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  String s = String.valueOf(c);
  System.debug('list after printing list ' + String.valueOf(c[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  String s = JSON.serialize(c);
  System.debug('list after json list ' + String.valueOf(c[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  Boolean b = c.contains(normal);
  System.debug('list after contains ' + String.valueOf(c[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  for (Id each : c) {}
  System.debug('list after for ' + String.valueOf(c[0]).length());
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  List<Id> d = c.clone();
  System.debug('list after clone ' + String.valueOf(c[0]).length());
}
if (true) {
  Set<Id> c = (Set<Id>) JSON.deserialize('["' + text + '"]', Set<Id>.class);
  String x; for (Id each : c) x = String.valueOf(each);
  System.debug('fresh set for ' + x.length());
}
if (true) {
  Map<Id, Integer> c = (Map<Id, Integer>) JSON.deserialize('{"' + text + '":1}', Map<Id, Integer>.class);
  String x; for (Id each : c.keySet()) x = String.valueOf(each);
  System.debug('fresh keys for ' + x.length());
}
if (true) {
  Map<Id, Integer> c = (Map<Id, Integer>) JSON.deserialize('{"' + text + '":1}', Map<Id, Integer>.class);
  System.debug('fresh keys list ' + String.valueOf(new List<Id>(c.keySet())[0]).length());
}
if (true) {
  Set<Id> c = (Set<Id>) JSON.deserialize('["' + text + '"]', Set<Id>.class);
  System.debug('fresh set print ' + String.valueOf(c));
}
if (true) {
  Map<Id, Integer> c = (Map<Id, Integer>) JSON.deserialize('{"' + text + '":1}', Map<Id, Integer>.class);
  System.debug('fresh keys print ' + String.valueOf(c));
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  System.debug('fresh list print ' + String.valueOf(c));
}
if (true) {
  List<Id> c = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
  System.debug(c);
  System.debug('fresh list after debug of list ' + String.valueOf(c[0]).length());
}
