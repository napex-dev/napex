// Whether the deserialized Ids a List or Set holds still print 15 characters after each call that reads the whole collection.
public class Holder {
  public List<Id> ids;
}
List<Id> madeList() { return (List<Id>) JSON.deserialize('["001000000000001AAA"]', List<Id>.class); }
Set<Id> madeSet() { return (Set<Id>) JSON.deserialize('["001000000000001AAA"]', Set<Id>.class); }
Integer len(List<Id> ids) { return String.valueOf(ids[0]).length(); }
Integer len(Set<Id> ids) { for (Id each : ids) return String.valueOf(each).length(); return 0; }
Id whole = '001000000000001AAA';
List<Id> a = madeList(); List<Id> b = madeList(); Set<Id> s = madeSet(); Set<Id> t = madeSet(); List<Id> target; Set<Id> intoSet; Boolean same;
same = new List<Id>{ whole } == b; System.debug('list == right ' + same + ' ' + len(b));
a = madeList(); b = madeList(); same = a == b; System.debug('list == both ' + same + ' ' + len(a) + ' ' + len(b));
a = madeList(); same = a == new List<Id>(); System.debug('list == of another size ' + same + ' ' + len(a));
a = madeList(); same = a == null; System.debug('list == null ' + same + ' ' + len(a));
a = madeList(); same = a == a; System.debug('list == itself ' + same + ' ' + len(a));
a = madeList(); b = madeList(); same = a != b; System.debug('list != ' + same + ' ' + len(a) + ' ' + len(b));
a = madeList(); b = madeList(); same = a.equals(b); System.debug('list equals ' + same + ' ' + len(a) + ' ' + len(b));
s = madeSet(); t = madeSet(); same = s == t; System.debug('set == ' + same + ' ' + len(s) + ' ' + len(t));
s = madeSet(); t = madeSet(); same = s.equals(t); System.debug('set equals ' + same + ' ' + len(s) + ' ' + len(t));
a = madeList(); b = madeList(); System.assertEquals(a, b); System.debug('list assertEquals ' + len(a) + ' ' + len(b));
s = madeSet(); t = madeSet(); System.assertEquals(s, t); System.debug('set assertEquals ' + len(s) + ' ' + len(t));
a = madeList(); Integer h = a.hashCode(); System.debug('list hashCode ' + (h == new List<Id>{ whole }.hashCode()) + ' ' + len(a));
s = madeSet(); h = s.hashCode(); System.debug('set hashCode ' + (h == new Set<Id>{ whole }.hashCode()) + ' ' + len(s));
a = madeList(); target = new List<Id>(); target.addAll(a); System.debug('list addAll list ' + len(a) + ' target ' + len(target));
s = madeSet(); target = new List<Id>(); target.addAll(s); System.debug('list addAll set ' + len(s) + ' target ' + len(target));
a = madeList(); intoSet = new Set<Id>(); intoSet.addAll(a); System.debug('set addAll list ' + len(a) + ' target ' + len(intoSet));
s = madeSet(); intoSet = new Set<Id>(); intoSet.addAll(s); System.debug('set addAll set ' + len(s) + ' target ' + len(intoSet));
a = madeList(); target = new List<Id>(a); System.debug('list of list ' + len(a) + ' target ' + len(target));
s = madeSet(); target = new List<Id>(s); System.debug('list of set ' + len(s) + ' target ' + len(target));
a = madeList(); intoSet = new Set<Id>(a); System.debug('set of list ' + len(a) + ' target ' + len(intoSet));
s = madeSet(); intoSet = new Set<Id>(s); System.debug('set of set ' + len(s) + ' target ' + len(intoSet));
s = madeSet(); intoSet = s.clone(); System.debug('set clone ' + len(s) + ' target ' + len(intoSet));
a = madeList(); intoSet = new Set<Id>{ whole }; same = intoSet.containsAll(a); System.debug('containsAll list ' + same + ' ' + len(a));
s = madeSet(); intoSet = new Set<Id>{ whole }; same = intoSet.containsAll(s); System.debug('containsAll set ' + same + ' ' + len(s));
s = madeSet(); same = s.retainAll(new Set<Id>{ whole }); System.debug('retainAll ' + same + ' ' + len(s));
a = madeList(); intoSet = new Set<Id>{ whole }; same = intoSet.removeAll(a); System.debug('removeAll list ' + same + ' ' + len(a));
a = madeList(); Integer at = a.indexOf(whole); System.debug('indexOf ' + at + ' ' + len(a));
a = madeList(); String joined = String.join(a, ','); System.debug('join ' + joined.length() + ' ' + len(a));
s = madeSet(); joined = String.join(s, ','); System.debug('join set ' + joined.length() + ' ' + len(s));
a = madeList(); joined = String.format('{0}', a); System.debug('format ' + joined.length() + ' ' + len(a));
a = madeList(); a.sort(); System.debug('sort ' + len(a));
a = madeList(); joined = String.valueOf(new Map<String, List<Id>>{ 'k' => a }); System.debug('print of a map of lists ' + joined.length() + ' ' + len(a));
a = madeList(); joined = String.valueOf(new List<List<Id>>{ a }); System.debug('print of a list of lists ' + joined.length() + ' ' + len(a));
Holder box = new Holder(); box.ids = madeList(); joined = String.valueOf(box); System.debug('print of a class ' + joined.length() + ' ' + len(box.ids));
box.ids = madeList(); joined = JSON.serialize(box); System.debug('json of a class ' + joined.length() + ' ' + len(box.ids));
List<String> texts = new List<String>(); a = madeList(); for (Id each : a) texts.add(each); System.debug('added to a List<String> ' + texts[0].length());
Iterator<Id> walk = madeList().iterator(); System.debug('iterator ' + String.valueOf(walk.next()).length());
a = madeList(); Id removed = a.remove(0); System.debug('remove ' + String.valueOf(removed).length());
a = new List<Id>(); for (Integer i = 0; i < 12; i++) a.addAll(madeList()); joined = String.valueOf(a); System.debug('print of 12 ' + joined.length() + ' first ' + String.valueOf(a[0]).length() + ' tenth ' + String.valueOf(a[9]).length() + ' last ' + String.valueOf(a[11]).length());
