// Cache.Org and Cache.Session statics on a 0 MB org: a qualified key, an unqualified one (the default partition), an invalid one.
for (String key : new List<String>{'local.SbZero.k', 'k', 'local.SbNope.k', 'local.k', '', null, 'a-b', 'local.SbZero.a-b'}) {
  try { Cache.Org.put(key, 'v'); System.debug('org put [' + key + '] ok'); } catch (Exception e) { System.debug('org put [' + key + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('org get [' + key + '] ' + Cache.Org.get(key)); } catch (Exception e) { System.debug('org get [' + key + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('org contains [' + key + '] ' + Cache.Org.contains(key)); } catch (Exception e) { System.debug('org contains [' + key + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('org remove [' + key + '] ' + Cache.Org.remove(key)); } catch (Exception e) { System.debug('org remove [' + key + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { Cache.Session.put(key, 'v'); System.debug('session put [' + key + '] ok'); } catch (Exception e) { System.debug('session put [' + key + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('session get [' + key + '] ' + Cache.Session.get(key)); } catch (Exception e) { System.debug('session get [' + key + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('session contains [' + key + '] ' + Cache.Session.contains(key)); } catch (Exception e) { System.debug('session contains [' + key + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('session remove [' + key + '] ' + Cache.Session.remove(key)); } catch (Exception e) { System.debug('session remove [' + key + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
}
