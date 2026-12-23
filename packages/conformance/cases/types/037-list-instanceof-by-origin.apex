// instanceof List<X> and the cast through Object, for lists of each origin.
List<String> out = new List<String>();
List<Account> typed = new List<Account>{ new Account(Name = 'a') };
List<SObject> upcast = typed;
List<SObject> added = new List<SObject>();
added.add(new Account(Name = 'a'));
List<SObject> addedAll = new List<SObject>();
addedAll.addAll(typed);
List<SObject> literal = new List<SObject>{ new Account(Name = 'a') };
List<Object> objs = new List<Object>();
objs.add(new Account(Name = 'a'));
List<Object> objsLiteral = new List<Object>{ new Account(Name = 'a') };
List<Object> objsOfTyped = typed;
Object[] origins = new Object[]{ typed, upcast, added, addedAll, literal, objs, objsLiteral, objsOfTyped };
String[] names = new String[]{ 'typed', 'upcast', 'added', 'addedAll', 'literal', 'objs', 'objsLiteral', 'objsOfTyped' };
for (Integer i = 0; i < origins.size(); i++) {
  Object o = origins[i];
  out.add(names[i] + ' instanceof Account ' + (o instanceof List<Account>) + ' SObject ' + (o instanceof List<SObject>) + ' Object ' + (o instanceof List<Object>) + ' Contact ' + (o instanceof List<Contact>) + ' String ' + (o instanceof List<String>));
  try { List<Account> r = (List<Account>) o; out.add(names[i] + ' through Object to Account ok ' + r.size()); } catch (Exception e) { out.add(names[i] + ' through Object to Account ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { List<SObject> r = (List<SObject>) o; out.add(names[i] + ' through Object to SObject ok ' + r.size()); } catch (Exception e) { out.add(names[i] + ' through Object to SObject ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { List<Object> r = (List<Object>) o; out.add(names[i] + ' through Object to Object ok ' + r.size()); } catch (Exception e) { out.add(names[i] + ' through Object to Object ' + e.getTypeName() + ': ' + e.getMessage()); }
}
for (String s : out) System.debug(s);
