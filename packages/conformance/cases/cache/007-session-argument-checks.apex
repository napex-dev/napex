// The Session cache's refusals: the time to live, the bulk limit, the key length and a value that is not a String.
Cache.SessionPartition p = Cache.Session.getPartition('local.SbZero');
for (Integer ttl : new List<Integer>{null, 0, 299, 300, 28800, 28801, 172800}) {
  try { p.put('k', 'v', ttl); System.debug('ttl ' + ttl + ' ok'); } catch (Exception e) { System.debug('ttl ' + ttl + ' ' + e.getTypeName() + ': ' + e.getMessage()); }
}
for (Integer n : new List<Integer>{10, 11}) {
  Set<String> keys = new Set<String>();
  for (Integer i = 0; i < n; i++) keys.add('k' + i);
  try { System.debug('get ' + n + ' keys ' + p.get(keys).size()); } catch (Exception e) { System.debug('get ' + n + ' keys ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('contains ' + n + ' keys ' + p.contains(keys).size()); } catch (Exception e) { System.debug('contains ' + n + ' keys ' + e.getTypeName() + ': ' + e.getMessage()); }
}
try { p.put('a'.repeat(51), 'v'); } catch (Exception e) { System.debug('51 chars ' + e.getTypeName() + ': ' + e.getMessage()); }
try { p.put('k', null); } catch (Exception e) { System.debug('null value ' + e.getTypeName() + ': ' + e.getMessage()); }
try { p.put('ü', 'v'); } catch (Exception e) { System.debug('umlaut ' + e.getTypeName() + ': ' + e.getMessage()); }
try { p.put('k', 'x'.repeat(200000)); System.debug('big value ok'); } catch (Exception e) { System.debug('big value ' + e.getTypeName() + ': ' + e.getMessage()); }
try { p.put('k', new Account(Name = 'a')); System.debug('sobject ok'); } catch (Exception e) { System.debug('sobject ' + e.getTypeName() + ': ' + e.getMessage()); }
try { p.put('k', new Object[]{1, 2}); System.debug('list ok'); } catch (Exception e) { System.debug('list ' + e.getTypeName() + ': ' + e.getMessage()); }
try { p.put('k', new Map<String, Object>{'a' => 1}); System.debug('map ok'); } catch (Exception e) { System.debug('map ' + e.getTypeName() + ': ' + e.getMessage()); }
