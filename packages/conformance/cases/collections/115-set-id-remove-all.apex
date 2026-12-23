List<String> out = new List<String>();
Id a = '001000000000001AAA';
Id b = '001000000000002AAA';
Id c = '001000000000003AAA';
Set<Id> ids = new Set<Id>{ a, b, c };
out.add('removeAll set ' + ids.removeAll(new Set<Id>{ b, '001000000000009AAA' }) + ' ' + ids);
out.add('removeAll none ' + ids.removeAll(new Set<Id>{ '001000000000009AAA' }) + ' ' + ids);
out.add('removeAll empty ' + ids.removeAll(new Set<Id>()) + ' ' + ids);
out.add('removeAll list ' + ids.removeAll(new List<Id>{ a }) + ' ' + ids);
Set<Id> again = new Set<Id>{ a, b, c };
Map<Id, String> byId = new Map<Id, String>{ a => 'x', c => 'y' };
out.add('removeAll keySet ' + again.removeAll(byId.keySet()) + ' ' + again);
Set<Id> retain = new Set<Id>{ a, b, c };
out.add('retainAll ' + retain.retainAll(new Set<Id>{ a, c }) + ' ' + retain);
out.add('containsAll ' + retain.containsAll(new Set<Id>{ a }) + ' ' + retain.containsAll(new List<Id>{ a, b }));
out.add('addAll ' + retain.addAll(new Set<Id>{ b }) + ' ' + retain);
try {
    Set<Id> s = new Set<Id>{ a };
    s.removeAll((Set<Id>) null);
    out.add('removeAll null ok ' + s);
} catch (Exception e) {
    out.add('removeAll null ' + e.getTypeName() + ' ' + e.getMessage());
}
for (String s : out) System.debug(s);
