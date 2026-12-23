// A partition with no capacity in the Organization cache (0 MB org).
Cache.OrgPartition p = Cache.Org.getPartition('local.SbZero');
System.debug('name ' + p.getName());
System.debug('available ' + p.isAvailable());
try { p.put('k', 'v'); System.debug('put ok'); } catch (Exception e) { System.debug('put ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('get ' + p.get('k')); } catch (Exception e) { System.debug('get ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('contains ' + p.contains('k')); } catch (Exception e) { System.debug('contains ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('getKeys ' + p.getKeys()); } catch (Exception e) { System.debug('getKeys ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('remove ' + p.remove('k')); } catch (Exception e) { System.debug('remove ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('get set ' + p.get(new Set<String>{'a', 'b'})); } catch (Exception e) { System.debug('get set ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('contains set ' + p.contains(new Set<String>{'a', 'b'})); } catch (Exception e) { System.debug('contains set ' + e.getTypeName() + ': ' + e.getMessage()); }
try { p.put('k', 'v', 600); System.debug('put ttl ok'); } catch (Exception e) { System.debug('put ttl ' + e.getTypeName() + ': ' + e.getMessage()); }
try { p.put('k', 'v', 600, Cache.Visibility.ALL, false); System.debug('put 5 ok'); } catch (Exception e) { System.debug('put 5 ' + e.getTypeName() + ': ' + e.getMessage()); }
