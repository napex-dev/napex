// A List<SObject> made with new, then filled by add: what the org lets it be cast to.
List<String> out = new List<String>();
List<SObject> empty = new List<SObject>();
try { List<Account> r = (List<Account>) empty; out.add('empty to Account ok ' + r.size()); } catch (Exception e) { out.add('empty to Account ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Sb_Parent__c> r = (List<Sb_Parent__c>) empty; out.add('empty to custom ok ' + r.size()); } catch (Exception e) { out.add('empty to custom ' + e.getTypeName() + ': ' + e.getMessage()); }
Object eo = empty;
out.add('empty instanceof Account ' + (eo instanceof List<Account>));
out.add('empty instanceof SObject ' + (eo instanceof List<SObject>));
out.add('empty instanceof Object ' + (eo instanceof List<Object>));

List<SObject> one = new List<SObject>();
one.add(new Account(Name = 'a'));
try { List<Account> r = (List<Account>) one; out.add('one Account to Account ok ' + r.size()); } catch (Exception e) { out.add('one Account to Account ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Contact> r = (List<Contact>) one; out.add('one Account to Contact ok ' + r.size()); } catch (Exception e) { out.add('one Account to Contact ' + e.getTypeName() + ': ' + e.getMessage()); }
Object oo = one;
out.add('one instanceof Account ' + (oo instanceof List<Account>));
out.add('one instanceof Contact ' + (oo instanceof List<Contact>));
out.add('one instanceof SObject ' + (oo instanceof List<SObject>));

List<SObject> custom = new List<SObject>();
custom.add(new Sb_Parent__c(Score__c = 1));
custom.add(new Sb_Parent__c(Score__c = 2));
try { List<Sb_Parent__c> r = (List<Sb_Parent__c>) custom; out.add('two custom to custom ok ' + r.size()); } catch (Exception e) { out.add('two custom to custom ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Account> r = (List<Account>) custom; out.add('two custom to Account ok ' + r.size()); } catch (Exception e) { out.add('two custom to Account ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> mixed = new List<SObject>();
mixed.add(new Account(Name = 'a'));
mixed.add(new Contact(LastName = 'c'));
try { List<Account> r = (List<Account>) mixed; out.add('mixed to Account ok ' + r.size()); } catch (Exception e) { out.add('mixed to Account ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Contact> r = (List<Contact>) mixed; out.add('mixed to Contact ok ' + r.size()); } catch (Exception e) { out.add('mixed to Contact ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<SObject> r = (List<SObject>) mixed; out.add('mixed to SObject ok ' + r.size()); } catch (Exception e) { out.add('mixed to SObject ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> contactFirst = new List<SObject>();
contactFirst.add(new Contact(LastName = 'c'));
contactFirst.add(new Account(Name = 'a'));
try { List<Contact> r = (List<Contact>) contactFirst; out.add('contact first to Contact ok ' + r.size()); } catch (Exception e) { out.add('contact first to Contact ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Account> r = (List<Account>) contactFirst; out.add('contact first to Account ok ' + r.size()); } catch (Exception e) { out.add('contact first to Account ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> nullFirst = new List<SObject>();
nullFirst.add(null);
nullFirst.add(new Account(Name = 'a'));
try { List<Account> r = (List<Account>) nullFirst; out.add('null then Account ok ' + r.size()); } catch (Exception e) { out.add('null then Account ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> onlyNull = new List<SObject>();
onlyNull.add(null);
try { List<Account> r = (List<Account>) onlyNull; out.add('only null ok ' + r.size()); } catch (Exception e) { out.add('only null ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> viaInstance = new List<SObject>();
SObject generic = new Account(Name = 'g');
viaInstance.add(generic);
try { List<Account> r = (List<Account>) viaInstance; out.add('added through SObject variable ok ' + r.size()); } catch (Exception e) { out.add('added through SObject variable ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> atIndex = new List<SObject>();
try { atIndex.add(0, new Account(Name = 'a')); } catch (Exception e) { out.add('add at index 0 of empty ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Account> r = (List<Account>) atIndex; out.add('add at index ok ' + r.size()); } catch (Exception e) { out.add('add at index ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> sized = new List<SObject>();
sized.add(new Account(Name = 'a'));
sized.add(new Account(Name = 'b'));
sized.remove(0);
sized.remove(0);
try { List<Account> r = (List<Account>) sized; out.add('added then removed all ok ' + r.size()); } catch (Exception e) { out.add('added then removed all ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> cleared = new List<SObject>();
cleared.add(new Account(Name = 'a'));
cleared.clear();
try { List<Account> r = (List<Account>) cleared; out.add('added then cleared ok ' + r.size()); } catch (Exception e) { out.add('added then cleared ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String s : out) System.debug(s);
