List<String> out = new List<String>();
Account a1 = new Account(Name = 'One'); Account a2 = new Account(Name = 'Two');
insert new List<Account>{ a1, a2 };
Map<Id, Account> m = new Map<Id, Account>();
m.putAll(new List<Account>{ a1, a2 });
out.add('account ' + m.size() + ' ' + m.get(a1.Id).Name + ' ' + m.get(a2.Id).Name);
Account a1b = new Account(Id = a1.Id, Name = 'OneB');
m.putAll(new List<Account>{ a1b, a1b });
out.add('duplicates ' + m.size() + ' ' + m.get(a1.Id).Name);
m.putAll(new List<Account>());
out.add('empty ' + m.size());
Map<Id, Account> m2 = new Map<Id, Account>();
m2.putAll(m);
out.add('from map ' + m2.size());
Sb_Parent__c p1 = new Sb_Parent__c(Score__c = 1); Sb_Parent__c p2 = new Sb_Parent__c(Score__c = 2);
insert new List<Sb_Parent__c>{ p1, p2 };
Map<Id, Sb_Parent__c> pm = new Map<Id, Sb_Parent__c>();
pm.putAll(new List<Sb_Parent__c>{ p1, p2 });
out.add('custom ' + pm.size() + ' ' + pm.get(p2.Id).Score__c);
Map<Id, Account> nm = new Map<Id, Account>();
try { nm.putAll(new List<Account>{ new Account(Name = 'NoId') }); out.add('null id ok ' + nm.size() + ' ' + nm.containsKey(null)); } catch (Exception e) { out.add('null id ' + e.getTypeName() + ' ' + e.getMessage()); }
try { nm.putAll(new List<Account>{ new Account(Name = 'NoId1'), new Account(Name = 'NoId2') }); out.add('two null ids ok ' + nm.size()); } catch (Exception e) { out.add('two null ids ' + e.getTypeName() + ' ' + e.getMessage()); }
Map<Id, Sb_Parent__c> pn = new Map<Id, Sb_Parent__c>();
try { pn.putAll(new List<Sb_Parent__c>{ new Sb_Parent__c() }); out.add('custom null id ok ' + pn.size()); } catch (Exception e) { out.add('custom null id ' + e.getTypeName() + ' ' + e.getMessage()); }
try { nm.putAll((List<Account>) null); out.add('null list ok'); } catch (Exception e) { out.add('null list ' + e.getTypeName() + ' ' + e.getMessage()); }
try { nm.putAll(new List<Account>{ null }); out.add('null element ok'); } catch (Exception e) { out.add('null element ' + e.getTypeName() + ' ' + e.getMessage()); }
Map<Id, SObject> gm = new Map<Id, SObject>();
gm.putAll(new List<SObject>{ a1, p1 });
out.add('sobject map ' + gm.size());
for (String s : out) System.debug(s);
