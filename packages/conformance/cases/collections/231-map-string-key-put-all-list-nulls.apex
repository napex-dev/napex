// Map<String, SObject>.putAll(List) with records without an Id and nulls in the list, beside the same for Map<Id, SObject>.
Account a = new Account(Name = 'A');
Account b = new Account(Name = 'B');
insert new List<Account>{ a, b };
Map<String, SObject> m = new Map<String, SObject>();
try {
    m.putAll(new List<SObject>{ new Account(Name = 'NoId') });
    System.debug('no id size ' + m.size());
    System.debug('containsKey(null) ' + m.containsKey(null) + ' get(null) ' + m.get(null)?.get('Name') + ' get empty ' + m.get('')?.get('Name') + ' containsKey text null ' + m.containsKey('null'));
    System.debug('keys ' + m.keySet().size() + ' contains null ' + m.keySet().contains(null));
    System.debug('after keySet containsKey(null) ' + m.containsKey(null) + ' get(null) ' + m.get(null)?.get('Name') + ' values ' + m.values().size());
} catch (Exception e) { System.debug('no id: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Map<String, SObject> two = new Map<String, SObject>();
    two.putAll(new List<SObject>{ new Account(Name = 'N1'), a, new Account(Name = 'N2') });
    System.debug('two no id size ' + two.size() + ' containsKey(null) ' + two.containsKey(null) + ' get(null) ' + two.get(null)?.get('Name'));
    for (String k : two.keySet()) System.debug('key null ' + (k == null) + ' ' + two.get(k)?.get('Name'));
    System.debug('after keySet containsKey(null) ' + two.containsKey(null) + ' get(null) ' + two.get(null)?.get('Name'));
} catch (Exception e) { System.debug('two no id: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Map<String, SObject> put = new Map<String, SObject>();
    put.putAll(new List<SObject>{ new Account(Name = 'NoId') });
    put.put(null, b);
    System.debug('put(null) after ' + put.size() + ' ' + put.containsKey(null) + ' ' + put.get(null)?.get('Name'));
} catch (Exception e) { System.debug('put(null) after: ' + e.getTypeName() + ': ' + e.getMessage()); }
Map<String, SObject> s = new Map<String, SObject>();
try {
    s.putAll(new List<SObject>{ a, null, b });
    System.debug('string null element ok ' + s.size());
} catch (Exception e) { System.debug('string null element: ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('string left ' + s.size() + ' a ' + s.containsKey(a.Id) + ' b ' + s.containsKey(b.Id) + ' null ' + s.containsKey(null));
try {
    new Map<String, SObject>().putAll(new List<SObject>{ null });
    System.debug('string only null ok');
} catch (Exception e) { System.debug('string only null: ' + e.getTypeName() + ': ' + e.getMessage()); }
Map<Id, SObject> i = new Map<Id, SObject>();
try {
    i.putAll(new List<SObject>{ a, null, b });
    System.debug('id null element ok ' + i.size());
} catch (Exception e) { System.debug('id null element: ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('id left ' + i.size() + ' a ' + i.containsKey(a.Id) + ' b ' + i.containsKey(b.Id) + ' null ' + i.containsKey(null));
