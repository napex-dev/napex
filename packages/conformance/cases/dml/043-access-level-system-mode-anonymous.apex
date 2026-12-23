List<String> out = new List<String>();
try { Database.insert(new Account(Name = 'S'), false, AccessLevel.SYSTEM_MODE); } catch (Exception e) { out.add('insert ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.insert(new List<Account>(), false, AccessLevel.SYSTEM_MODE); } catch (Exception e) { out.add('insertList ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.update(new Account(), new Database.DmlOptions(), AccessLevel.SYSTEM_MODE); } catch (Exception e) { out.add('updateOpts ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.upsert(new Account(Name = 'S'), false, AccessLevel.SYSTEM_MODE); } catch (Exception e) { out.add('upsert ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.delete(new List<Account>(), false, AccessLevel.SYSTEM_MODE); } catch (Exception e) { out.add('delete ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.query('SELECT Id FROM Account', AccessLevel.SYSTEM_MODE); } catch (Exception e) { out.add('query ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.getQueryLocator('SELECT Id FROM Account', AccessLevel.SYSTEM_MODE); } catch (Exception e) { out.add('locator ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.getQueryLocatorWithBinds('SELECT Id FROM Account', new Map<String, Object>(), AccessLevel.SYSTEM_MODE); } catch (Exception e) { out.add('locatorBinds ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.query('SELECT Id FROM Account', null); } catch (Exception e) { out.add('queryNullLevel ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
