List<String> out = new List<String>();
Boolean nb = null;
AccessLevel nl = null;
Account good = new Account(Name = 'G');
try { Database.SaveResult r = Database.insert(good, nb, AccessLevel.USER_MODE); out.add('insertNullBool ' + r.isSuccess()); } catch (Exception e) { out.add('insertNullBool ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.insert(new Account(Name = 'G2'), false, nl); } catch (Exception e) { out.add('insertNullLevel ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.insert(new List<Account>{ new Account(Name = 'G3') }, true, nl); } catch (Exception e) { out.add('insertListNullLevel ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.upsert(new Account(Name = 'G4'), false, nl); } catch (Exception e) { out.add('upsertNullLevel ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(good, false, nl); } catch (Exception e) { out.add('deleteNullLevel ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.insert(new List<Account>{ null }, false, AccessLevel.USER_MODE); } catch (Exception e) { out.add('insertNullElement ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(new List<Id>{ null }, false, AccessLevel.USER_MODE); } catch (Exception e) { out.add('deleteListNullId ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.update((Account) null, false, AccessLevel.USER_MODE); } catch (Exception e) { out.add('updateNull ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.insert((List<Account>) null, false, AccessLevel.USER_MODE); } catch (Exception e) { out.add('insertNullList ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.update(new List<Account>{ new Account(Name = 'NoId') }, true, AccessLevel.USER_MODE); } catch (Exception e) { out.add('updateNoId ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(new Account(Name = 'NoId'), true, AccessLevel.USER_MODE); } catch (Exception e) { out.add('deleteNoId ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.insert(new List<SObject>{ new Account(Name = 'Mix'), new Contact(LastName = 'Mix') }, false, AccessLevel.USER_MODE); out.add('mixed ok'); } catch (Exception e) { out.add('mixed ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.insert(new List<Account>{ good, good }, false, AccessLevel.USER_MODE); } catch (Exception e) { out.add('duplicates ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.upsert((List<Account>) null, false, AccessLevel.USER_MODE); } catch (Exception e) { out.add('upsertNullList ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete((Account) null, false, AccessLevel.USER_MODE); } catch (Exception e) { out.add('deleteNullRecord ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.insert(good, nb, nl); } catch (Exception e) { out.add('bothNull ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
