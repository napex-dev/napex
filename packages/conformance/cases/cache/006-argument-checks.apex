// What a partition refuses before it stores: keys, values, the bulk limit, the time to live, the visibility.
Cache.OrgPartition p = Cache.Org.getPartition('local.SbZero');
String long50 = 'a'.repeat(50);
String long51 = 'a'.repeat(51);
for (String key : new List<String>{long50, long51, null, '', 'a-b', 'a b', 'a_b', 'A1', 'ü'}) {
  String shown = key == null ? 'null' : (key.length() > 10 ? key.length() + ' chars' : key);
  try { p.put(key, 'v'); System.debug('put [' + shown + '] ok'); } catch (Exception e) { System.debug('put [' + shown + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { p.get(key); System.debug('get [' + shown + '] ok'); } catch (Exception e) { System.debug('get [' + shown + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { p.contains(key); System.debug('contains [' + shown + '] ok'); } catch (Exception e) { System.debug('contains [' + shown + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { p.remove(key); System.debug('remove [' + shown + '] ok'); } catch (Exception e) { System.debug('remove [' + shown + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
}
try { p.put('k', null); System.debug('null value ok'); } catch (Exception e) { System.debug('null value ' + e.getTypeName() + ': ' + e.getMessage()); }
for (Integer ttl : new List<Integer>{null, 0, 1, 299, 300, 172800, 172801, -1}) {
  try { p.put('k', 'v', ttl); System.debug('ttl ' + ttl + ' ok'); } catch (Exception e) { System.debug('ttl ' + ttl + ' ' + e.getTypeName() + ': ' + e.getMessage()); }
}
try { p.put('k', 'v', 600, null, false); System.debug('null visibility ok'); } catch (Exception e) { System.debug('null visibility ' + e.getTypeName() + ': ' + e.getMessage()); }
try { p.put('k', 'v', 600, Cache.Visibility.NAMESPACE, null); System.debug('null immutable ok'); } catch (Exception e) { System.debug('null immutable ' + e.getTypeName() + ': ' + e.getMessage()); }
for (Integer n : new List<Integer>{0, 1, 10, 11}) {
  Set<String> keys = new Set<String>();
  for (Integer i = 0; i < n; i++) keys.add('k' + i);
  try { System.debug('get ' + n + ' keys ' + p.get(keys).size()); } catch (Exception e) { System.debug('get ' + n + ' keys ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('contains ' + n + ' keys ' + p.contains(keys).size()); } catch (Exception e) { System.debug('contains ' + n + ' keys ' + e.getTypeName() + ': ' + e.getMessage()); }
}
try { p.get(new Set<String>{'a', 'b-c'}); System.debug('bad key in set ok'); } catch (Exception e) { System.debug('bad key in set ' + e.getTypeName() + ': ' + e.getMessage()); }
try { p.put('k', 'x'.repeat(200000)); System.debug('big value ok'); } catch (Exception e) { System.debug('big value ' + e.getTypeName() + ': ' + e.getMessage()); }
