// Map<String, SObject>.putAll(List): the key's text, how it is found, repeated records, and the lists and value types it takes.
Account a = new Account(Name = 'A');
Account b = new Account(Name = 'B');
Contact c = new Contact(LastName = 'C');
Sb_Parent__c p = new Sb_Parent__c(Score__c = 1);
insert new List<SObject>{ a, b, c, p };
String id18 = a.Id;
String id15 = id18.left(15);
Map<String, SObject> m = new Map<String, SObject>();
m.putAll(new List<SObject>{ a });
String k = new List<String>(m.keySet())[0];
System.debug('size ' + m.size() + ' key length ' + k.length() + ' is the 18 id ' + k.equals(id18));
System.debug('get 18 ' + m.get(id18)?.get('Name') + ' get Id ' + m.get(a.Id)?.get('Name') + ' get 15 ' + m.get(id15)?.get('Name'));
System.debug('get lower ' + m.get(id18.toLowerCase())?.get('Name') + ' get swapped case ' + m.get(id18.swapCase())?.get('Name'));
System.debug('containsKey 18 ' + m.containsKey(id18) + ' 15 ' + m.containsKey(id15) + ' lower ' + m.containsKey(id18.toLowerCase()) + ' swapped case ' + m.containsKey(id18.swapCase()));
System.debug('keySet contains 18 ' + m.keySet().contains(id18) + ' 15 ' + m.keySet().contains(id15) + ' lower ' + m.keySet().contains(id18.toLowerCase()));
System.debug('same instance ' + (m.get(id18) === a));
m.putAll(new List<SObject>{ b, b });
System.debug('same record twice ' + m.size() + ' ' + m.get(b.Id)?.get('Name'));
m.putAll(new List<SObject>{ new Account(Id = a.Id, Name = 'First'), new Account(Id = a.Id, Name = 'Last') });
System.debug('two instances one id ' + m.size() + ' ' + m.get(id18)?.get('Name') + ' original ' + a.Name);
m.put(id15, b);
System.debug('after put 15 ' + m.size() + ' ' + m.get(id15)?.get('Name') + ' ' + m.get(id18)?.get('Name'));
m.putAll(new List<SObject>{ a });
System.debug('putAll again ' + m.size() + ' ' + m.get(id15)?.get('Name') + ' ' + m.get(id18)?.get('Name'));
m.put('other', b);
m.putAll(new List<SObject>());
System.debug('empty list ' + m.size());
m.putAll(new List<SObject>{ c, p });
System.debug('mixed ' + m.size() + ' ' + m.get(c.Id)?.getSObjectType() + ' ' + m.get(p.Id)?.getSObjectType());
try { List<SObject> none = null; m.putAll(none); System.debug('null list ok ' + m.size()); } catch (Exception e) { System.debug('null list ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Map<String, SObject> w = new Map<String, SObject>(); w.putAll(new List<Account>{ a, b }); System.debug('widened ' + w.size() + ' ' + w.get(a.Id)?.get('Name')); } catch (Exception e) { System.debug('widened ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Map<String, Account> t = new Map<String, Account>(); t.putAll(new List<Account>{ a, b }); System.debug('typed ' + t.size() + ' ' + t.get(b.Id)?.Name); } catch (Exception e) { System.debug('typed ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Map<String, Sb_Parent__c> s = new Map<String, Sb_Parent__c>(); s.putAll(new List<Sb_Parent__c>{ p }); System.debug('custom ' + s.size() + ' ' + s.get(p.Id)?.Score__c); } catch (Exception e) { System.debug('custom ' + e.getTypeName() + ': ' + e.getMessage()); }
