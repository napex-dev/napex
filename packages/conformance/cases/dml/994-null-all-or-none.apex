// What each Database method says when allOrNone is a null Boolean.
Boolean flag;
List<String> out = new List<String>();
Account a = new Account(Name = 'Sb null flag');
insert a;
Account dup = new Account(Name = 'Sb null flag twin');
insert dup;
try { Database.insert(new Account(Name = 'x'), flag); out.add('insert ok'); } catch (Exception e) { out.add('insert ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.insert(new List<Account>{ new Account(Name = 'x') }, flag); out.add('insert list ok'); } catch (Exception e) { out.add('insert list ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.update(a, flag); out.add('update ok'); } catch (Exception e) { out.add('update ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.upsert(a, flag); out.add('upsert ok'); } catch (Exception e) { out.add('upsert ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.upsert(a, Account.Id, flag); out.add('upsert field ok'); } catch (Exception e) { out.add('upsert field ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.merge(a, dup.Id, flag); out.add('merge ok'); } catch (Exception e) { out.add('merge ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.delete(a, flag); out.add('delete ok'); } catch (Exception e) { out.add('delete ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.delete(a.Id, flag); out.add('delete id ok'); } catch (Exception e) { out.add('delete id ' + e.getTypeName() + ': ' + e.getMessage()); }
Account gone = new Account(Name = 'Sb null flag gone');
insert gone;
delete gone;
try { Database.undelete(gone, flag); out.add('undelete ok'); } catch (Exception e) { out.add('undelete ' + e.getTypeName() + ': ' + e.getMessage()); }
out.add('deleted ' + [SELECT IsDeleted FROM Account WHERE Id = :gone.Id ALL ROWS].IsDeleted);
try { Database.undelete(new List<Id>{ gone.Id }, flag); out.add('undelete list ok'); } catch (Exception e) { out.add('undelete list ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String line : out) System.debug(line);
