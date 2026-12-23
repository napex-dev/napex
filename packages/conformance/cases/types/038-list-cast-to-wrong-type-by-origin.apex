// The exception a cast to the wrong list type raises for lists of each origin, and what a later add to a narrowed list does.
List<String> out = new List<String>();
List<SObject> added = new List<SObject>();
added.add(new Account(Name = 'a'));
try { List<String> r = (List<String>) (Object) added; out.add('built Account list to String ok ' + r.size()); } catch (Exception e) { out.add('built Account list to String ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Id> r = (List<Id>) (Object) added; out.add('built Account list to Id ok ' + r.size()); } catch (Exception e) { out.add('built Account list to Id ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Set<SObject> r = (Set<SObject>) (Object) added; out.add('built Account list to Set<SObject> ok ' + r.size()); } catch (Exception e) { out.add('built Account list to Set<SObject> ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> empty = new List<SObject>();
try { List<String> r = (List<String>) (Object) empty; out.add('empty built list to String ok ' + r.size()); } catch (Exception e) { out.add('empty built list to String ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Contact> r = (List<Contact>) (Object) empty; out.add('empty built list to Contact ok ' + r.size()); } catch (Exception e) { out.add('empty built list to Contact ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> objs = new List<Object>{ new Account(Name = 'a') };
try { List<Account> r = (List<Account>) objs; out.add('List<Object> of Account to Account ok ' + r.size()); } catch (Exception e) { out.add('List<Object> of Account to Account ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<SObject> r = (List<SObject>) objs; out.add('List<Object> of Account to SObject ok ' + r.size()); } catch (Exception e) { out.add('List<Object> of Account to SObject ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> strs = new List<Object>{ 'x' };
try { List<String> r = (List<String>) strs; out.add('List<Object> of String to String ok ' + r.size()); } catch (Exception e) { out.add('List<Object> of String to String ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Object> emptyObjs = new List<Object>();
try { List<String> r = (List<String>) emptyObjs; out.add('empty List<Object> to String ok ' + r.size()); } catch (Exception e) { out.add('empty List<Object> to String ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> viaTyped = new List<Account>{ new Account(Name = 'a') };
try { viaTyped.add(new Contact(LastName = 'c')); out.add('add Contact to Account list seen as SObject ok ' + viaTyped.size()); } catch (Exception e) { out.add('add Contact to Account list seen as SObject ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> viaBuilt = new List<SObject>();
viaBuilt.add(new Account(Name = 'a'));
try { viaBuilt.add(new Contact(LastName = 'c')); out.add('add Contact to built list with an Account ok ' + viaBuilt.size()); } catch (Exception e) { out.add('add Contact to built list with an Account ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Account> r = (List<Account>) viaBuilt; out.add('built list after Contact added to Account ok ' + r.size()); } catch (Exception e) { out.add('built list after Contact added to Account ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> afterCast = new List<SObject>();
afterCast.add(new Account(Name = 'a'));
try { List<Account> r = (List<Account>) afterCast; afterCast.add(new Account(Name = 'b')); out.add('cast then add to original ok ' + r.size() + ' ' + afterCast.size()); } catch (Exception e) { out.add('cast then add to original ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> shared = new List<SObject>();
shared.add(new Account(Name = 'a'));
try { List<Account> r = (List<Account>) shared; r.add(new Account(Name = 'b')); out.add('add through the cast list ok ' + shared.size()); } catch (Exception e) { out.add('add through the cast list ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> typedSeen = new List<Account>();
try { typedSeen.add(new Contact(LastName = 'c')); out.add('add Contact to empty typed list ok'); } catch (Exception e) { out.add('add Contact to empty typed list ' + e.getTypeName() + ': ' + e.getMessage()); }
try { typedSeen.addAll(new List<Contact>{ new Contact(LastName = 'c') }); out.add('addAll Contact to empty typed list ok'); } catch (Exception e) { out.add('addAll Contact to empty typed list ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String s : out) System.debug(s);
