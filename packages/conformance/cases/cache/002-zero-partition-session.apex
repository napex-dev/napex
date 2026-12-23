// A partition with no capacity in the Session cache (0 MB org).
try {
  Cache.SessionPartition p = Cache.Session.getPartition('local.SbZero');
  System.debug('name ' + p.getName());
  System.debug('available ' + p.isAvailable());
  try { p.put('k', 'v'); System.debug('put ok'); } catch (Exception e) { System.debug('put ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('get ' + p.get('k')); } catch (Exception e) { System.debug('get ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('contains ' + p.contains('k')); } catch (Exception e) { System.debug('contains ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('getKeys ' + p.getKeys()); } catch (Exception e) { System.debug('getKeys ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { System.debug('remove ' + p.remove('k')); } catch (Exception e) { System.debug('remove ' + e.getTypeName() + ': ' + e.getMessage()); }
} catch (Exception e) {
  System.debug('getPartition ' + e.getTypeName() + ': ' + e.getMessage());
}
System.debug('Session.isAvailable ' + Cache.Session.isAvailable());
