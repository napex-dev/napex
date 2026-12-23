// Where a List<SObject> comes from decides what it can be cast to: literals, copies, aliases, map values, sublists, JSON, newSObject.
public class Maker {
  public List<SObject> viaReturn(List<Account> accs) { return (List<SObject>) accs; }
  public List<SObject> viaNew(List<Account> accs) { List<SObject> l = new List<SObject>(); for (Account a : accs) l.add(a); return l; }
  public List<Account> backToAccount(List<SObject> l) { return (List<Account>) l; }
}
Maker mk = new Maker();
List<String> out = new List<String>();
List<Account> accs = new List<Account>{ new Account(Name = 'lt-033-a'), new Account(Name = 'lt-033-b') };
insert accs;

List<SObject> literal = new List<SObject>{ new Account(Name = 'l') };
try { List<Account> r = (List<Account>) literal; out.add('literal ok ' + r.size()); } catch (Exception e) { out.add('literal ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> literalEmpty = new List<SObject>{};
try { List<Account> r = (List<Account>) literalEmpty; out.add('literal empty ok ' + r.size()); } catch (Exception e) { out.add('literal empty ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> literalMixed = new List<SObject>{ new Account(Name = 'l'), new Contact(LastName = 'c') };
try { List<Account> r = (List<Account>) literalMixed; out.add('literal mixed ok ' + r.size()); } catch (Exception e) { out.add('literal mixed ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> alias = (List<SObject>) accs;
try { List<Account> r = (List<Account>) alias; out.add('alias of typed ok ' + r.size()); } catch (Exception e) { out.add('alias of typed ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> ctor = new List<SObject>();
ctor.addAll(accs);
try { List<Account> r = (List<Account>) ctor; out.add('addAll of typed ok ' + r.size()); } catch (Exception e) { out.add('addAll of typed ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> cloned = new List<SObject>(new List<SObject>{ new Account(Name = 'k') });
try { List<Account> r = (List<Account>) cloned; out.add('copy of built list ok ' + r.size()); } catch (Exception e) { out.add('copy of built list ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> cl = ((List<SObject>) accs).clone();
try { List<Account> r = (List<Account>) cl; out.add('clone of typed ok ' + r.size()); } catch (Exception e) { out.add('clone of typed ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> builtList = new List<SObject>();
builtList.add(new Account(Name = 'k'));
List<SObject> cl2 = builtList.clone();
try { List<Account> r = (List<Account>) cl2; out.add('clone of built ok ' + r.size()); } catch (Exception e) { out.add('clone of built ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> deep = builtList.deepClone();
try { List<Account> r = (List<Account>) deep; out.add('deepClone of built ok ' + r.size()); } catch (Exception e) { out.add('deepClone of built ' + e.getTypeName() + ': ' + e.getMessage()); }

try { List<Account> r = (List<Account>) mk.viaReturn(accs); out.add('returned typed ok ' + r.size()); } catch (Exception e) { out.add('returned typed ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Account> r = (List<Account>) mk.viaNew(accs); out.add('returned built ok ' + r.size()); } catch (Exception e) { out.add('returned built ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Account> r = mk.backToAccount(mk.viaNew(accs)); out.add('cast inside callee ok ' + r.size()); } catch (Exception e) { out.add('cast inside callee ' + e.getTypeName() + ': ' + e.getMessage()); }

Map<Id, SObject> bySobject = new Map<Id, SObject>();
Map<Id, Account> byAccount = new Map<Id, Account>(accs);
try { List<Account> r = (List<Account>) byAccount.values(); out.add('Map<Id,Account>.values ok ' + r.size()); } catch (Exception e) { out.add('Map<Id,Account>.values ' + e.getTypeName() + ': ' + e.getMessage()); }
Map<Id, SObject> asSobjectMap = new Map<Id, SObject>(accs);
try { List<Account> r = (List<Account>) asSobjectMap.values(); out.add('Map<Id,SObject>.values from list ok ' + r.size()); } catch (Exception e) { out.add('Map<Id,SObject>.values from list ' + e.getTypeName() + ': ' + e.getMessage()); }
Map<String, SObject> byName = new Map<String, SObject>();
byName.put('a', new Account(Name = 'a'));
try { List<Account> r = (List<Account>) byName.values(); out.add('Map<String,SObject>.values after put ok ' + r.size()); } catch (Exception e) { out.add('Map<String,SObject>.values after put ' + e.getTypeName() + ': ' + e.getMessage()); }
Map<String, SObject> emptyMap = new Map<String, SObject>();
try { List<Account> r = (List<Account>) emptyMap.values(); out.add('empty Map<String,SObject>.values ok ' + r.size()); } catch (Exception e) { out.add('empty Map<String,SObject>.values ' + e.getTypeName() + ': ' + e.getMessage()); }

try { Type t = Type.forName('List<Account>'); List<SObject> r = (List<SObject>) t.newInstance(); r.add(new Account(Name = 't')); List<Account> back = (List<Account>) r; out.add('Type.forName List<Account> ok ' + back.size()); } catch (Exception e) { out.add('Type.forName List<Account> ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<SObject> r = (List<SObject>) JSON.deserialize('[{"attributes":{"type":"Account"},"Name":"j"}]', List<SObject>.class); List<Account> back = (List<Account>) r; out.add('JSON List<SObject> ok ' + back.size()); } catch (Exception e) { out.add('JSON List<SObject> ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<SObject> r = (List<SObject>) JSON.deserialize('[{"Name":"j"}]', List<Account>.class); List<Account> back = (List<Account>) r; out.add('JSON List<Account> ok ' + back.size()); } catch (Exception e) { out.add('JSON List<Account> ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<SObject> r = (List<SObject>) JSON.deserialize('[]', List<SObject>.class); List<Account> back = (List<Account>) r; out.add('JSON empty List<SObject> ok ' + back.size()); } catch (Exception e) { out.add('JSON empty List<SObject> ' + e.getTypeName() + ': ' + e.getMessage()); }
delete accs;
for (String s : out) System.debug(s);
