// What the Database methods that take an AccessLevel say when allOrNone is a null Boolean.
Boolean flag;
List<String> out = new List<String>();
Account a = new Account(Name = 'Sb null flag');
insert a;
Account dup = new Account(Name = 'Sb null flag twin');
insert dup;
AccessLevel level = AccessLevel.SYSTEM_MODE;
try { Database.insert(new Account(Name = 'x'), flag, level); out.add('insert ok'); } catch (Exception e) { out.add('insert ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.update(a, flag, level); out.add('update ok'); } catch (Exception e) { out.add('update ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.upsert(a, flag, level); out.add('upsert ok'); } catch (Exception e) { out.add('upsert ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.upsert(new List<Account>{ a }, flag); out.add('upsert list ok'); } catch (Exception e) { out.add('upsert list ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.merge(a, dup.Id, flag, level); out.add('merge ok'); } catch (Exception e) { out.add('merge ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.delete(a, flag, level); out.add('delete ok'); } catch (Exception e) { out.add('delete ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.delete(a.Id, flag, level); out.add('delete id ok'); } catch (Exception e) { out.add('delete id ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.delete(new List<Id>{ a.Id }, flag); out.add('delete ids ok'); } catch (Exception e) { out.add('delete ids ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.delete(new List<Account>{ a }, flag); out.add('delete list ok'); } catch (Exception e) { out.add('delete list ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.undelete(a.Id, flag, level); out.add('undelete ok'); } catch (Exception e) { out.add('undelete ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String line : out) System.debug(line);
