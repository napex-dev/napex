List<String> out = new List<String>();
Object o = new BatSObject();
try { Database.Batchable<Object> b = (Database.Batchable<Object>) o; out.add('cast ok ' + (Database.executeBatch(b) != null)); } catch (Exception e) { out.add('cast ' + e.getTypeName() + ' ' + e.getMessage()); }
out.add('instanceof Batchable<Object> ' + (o instanceof Database.Batchable<Object>));
out.add('instanceof Batchable<SObject> ' + (o instanceof Database.Batchable<SObject>));
out.add('instanceof Batchable<Account> ' + (o instanceof Database.Batchable<Account>));
Object a = new BatAccount();
try { Database.Batchable<Object> b = (Database.Batchable<Object>) a; out.add('account cast ok ' + (b != null)); } catch (Exception e) { out.add('account cast ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.Batchable<SObject> b = (Database.Batchable<SObject>) a; out.add('account as SObject ok ' + (b != null)); } catch (Exception e) { out.add('account as SObject ' + e.getTypeName() + ' ' + e.getMessage()); }
Object ob = new BatObject();
try { Database.Batchable<SObject> b = (Database.Batchable<SObject>) ob; out.add('object as SObject ok ' + (b != null)); } catch (Exception e) { out.add('object as SObject ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.Batchable<String> b = (Database.Batchable<String>) o; out.add('as String ok ' + (b != null)); } catch (Exception e) { out.add('as String ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Database.Batchable<Object> b = (Database.Batchable<Object>) 'text'; out.add('string cast ok'); } catch (Exception e) { out.add('string cast ' + e.getTypeName() + ' ' + e.getMessage()); }
Object nothing = null;
try { Database.Batchable<Object> b = (Database.Batchable<Object>) nothing; out.add('null cast ok ' + (b == null)); } catch (Exception e) { out.add('null cast ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
