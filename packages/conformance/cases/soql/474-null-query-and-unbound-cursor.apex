// What getQueryLocator says for a null query, and the cursor methods for a bind the map lacks.
String q;
List<String> out = new List<String>();
try { Database.getQueryLocator(q); out.add('locator ok'); } catch (Exception e) { out.add('locator ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.getQueryLocator(q, AccessLevel.USER_MODE); out.add('locator level ok'); } catch (Exception e) { out.add('locator level ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.getCursor(q); out.add('cursor ok'); } catch (Exception e) { out.add('cursor ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.getCursorWithBinds('SELECT Id FROM Account WHERE Name = :x', new Map<String, Object>(), AccessLevel.USER_MODE); out.add('cursor binds ok'); } catch (Exception e) { out.add('cursor binds ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.getPaginationCursorWithBinds('SELECT Id FROM Account WHERE Name = :x', new Map<String, Object>(), AccessLevel.USER_MODE); out.add('pagination binds ok'); } catch (Exception e) { out.add('pagination binds ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String line : out) System.debug(line);
