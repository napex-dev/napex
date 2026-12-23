// A List<SObject> made with new and filled by addAll from typed lists, sets and queries.
List<String> out = new List<String>();
List<Account> accs = new List<Account>{ new Account(Name = 'a'), new Account(Name = 'b') };
List<Contact> cons = new List<Contact>{ new Contact(LastName = 'c') };

List<SObject> fromTyped = new List<SObject>();
fromTyped.addAll(accs);
try { List<Account> r = (List<Account>) fromTyped; out.add('addAll List<Account> to Account ok ' + r.size()); } catch (Exception e) { out.add('addAll List<Account> to Account ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Contact> r = (List<Contact>) fromTyped; out.add('addAll List<Account> to Contact ok ' + r.size()); } catch (Exception e) { out.add('addAll List<Account> to Contact ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> fromEmpty = new List<SObject>();
fromEmpty.addAll(new List<Account>());
try { List<Account> r = (List<Account>) fromEmpty; out.add('addAll empty List<Account> ok ' + r.size()); } catch (Exception e) { out.add('addAll empty List<Account> ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> twoSteps = new List<SObject>();
twoSteps.addAll(accs);
twoSteps.addAll(accs);
try { List<Account> r = (List<Account>) twoSteps; out.add('addAll twice ok ' + r.size()); } catch (Exception e) { out.add('addAll twice ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> bothTypes = new List<SObject>();
bothTypes.addAll(accs);
bothTypes.addAll(cons);
try { List<Account> r = (List<Account>) bothTypes; out.add('addAll Account then Contact to Account ok ' + r.size()); } catch (Exception e) { out.add('addAll Account then Contact to Account ' + e.getTypeName() + ': ' + e.getMessage()); }
try { List<Contact> r = (List<Contact>) bothTypes; out.add('addAll Account then Contact to Contact ok ' + r.size()); } catch (Exception e) { out.add('addAll Account then Contact to Contact ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> addThenAll = new List<SObject>();
addThenAll.add(new Account(Name = 'x'));
addThenAll.addAll(accs);
try { List<Account> r = (List<Account>) addThenAll; out.add('add then addAll ok ' + r.size()); } catch (Exception e) { out.add('add then addAll ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> fromSobjectList = new List<SObject>();
List<SObject> asSobjects = accs;
fromSobjectList.addAll(asSobjects);
try { List<Account> r = (List<Account>) fromSobjectList; out.add('addAll typed list seen as List<SObject> ok ' + r.size()); } catch (Exception e) { out.add('addAll typed list seen as List<SObject> ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> fromBuilt = new List<SObject>();
List<SObject> built = new List<SObject>();
built.add(new Account(Name = 'z'));
fromBuilt.addAll(built);
try { List<Account> r = (List<Account>) fromBuilt; out.add('addAll built list ok ' + r.size()); } catch (Exception e) { out.add('addAll built list ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> fromBuiltEmpty = new List<SObject>();
fromBuiltEmpty.addAll(new List<SObject>());
try { List<Account> r = (List<Account>) fromBuiltEmpty; out.add('addAll empty built list ok ' + r.size()); } catch (Exception e) { out.add('addAll empty built list ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> fromQuery = new List<SObject>();
insert new Account(Name = 'lt-032');
fromQuery.addAll([SELECT Id FROM Account WHERE Name = 'lt-032']);
try { List<Account> r = (List<Account>) fromQuery; out.add('addAll query ok ' + r.size()); } catch (Exception e) { out.add('addAll query ' + e.getTypeName() + ': ' + e.getMessage()); }
List<SObject> fromEmptyQuery = new List<SObject>();
fromEmptyQuery.addAll([SELECT Id FROM Account WHERE Name = 'lt-032-none']);
try { List<Account> r = (List<Account>) fromEmptyQuery; out.add('addAll empty query ok ' + r.size()); } catch (Exception e) { out.add('addAll empty query ' + e.getTypeName() + ': ' + e.getMessage()); }

List<SObject> fromSet = new List<SObject>();
fromSet.addAll(new Set<SObject>{ new Account(Name = 's') });
try { List<Account> r = (List<Account>) fromSet; out.add('addAll set ok ' + r.size()); } catch (Exception e) { out.add('addAll set ' + e.getTypeName() + ': ' + e.getMessage()); }

delete [SELECT Id FROM Account WHERE Name = 'lt-032'];
for (String s : out) System.debug(s);
