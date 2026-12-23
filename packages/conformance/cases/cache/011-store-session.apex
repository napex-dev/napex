// variant: platform-cache
// The Session cache stores in anonymous Apex, apart from the Organization cache; the statics and the default partition.
System.debug('isAvailable ' + Cache.Session.isAvailable());
Cache.SessionPartition p = Cache.Session.getPartition('local.SbCache');
System.debug('available ' + p.isAvailable());
System.debug('capacity ' + p.getCapacity());
p.put('k', 'v');
System.debug('get ' + p.get('k'));
System.debug('contains ' + p.contains('k'));
System.debug('keys ' + p.getKeys());
System.debug('org contains the session key ' + Cache.Org.getPartition('local.SbCache').contains('k'));
Cache.Session.put('local.SbCache.q', 'qualified');
System.debug('qualified ' + Cache.Session.get('local.SbCache.q') + ' ' + p.get('q'));
Cache.Session.put('plain', 'default');
System.debug('default ' + Cache.Session.get('plain') + ' ' + p.get('plain'));
System.debug('contains ' + Cache.Session.contains('local.SbCache.q') + ' ' + Cache.Session.contains('plain'));
System.debug('remove ' + Cache.Session.remove('plain') + ' ' + Cache.Session.remove('plain'));
Cache.Org.put('local.SbCache.o', 'org');
Cache.Org.put('orgdefault', 'od');
System.debug('org ' + Cache.Org.get('local.SbCache.o') + ' ' + Cache.Org.get('orgdefault') + ' ' + Cache.Org.getPartition('local.SbCache').get('orgdefault'));
System.debug('session sees org key ' + p.contains('o'));
Cache.Org.put('local.SbCache.ttl', 'v', 300);
Cache.Org.put('local.SbCache.ttl2', 'v', 600, Cache.Visibility.ALL, true);
System.debug('ttl keys ' + Cache.Org.getPartition('local.SbCache').contains('ttl') + ' ' + Cache.Org.getPartition('local.SbCache').contains('ttl2'));
try { Cache.Org.put('local.SbCache.ttl2', 'again', 600, Cache.Visibility.ALL, true); System.debug('overwrite immutable ok ' + Cache.Org.get('local.SbCache.ttl2')); } catch (Exception e) { System.debug('overwrite immutable ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('zero partition in this org ' + Cache.Org.getPartition('local.SbZero').getCapacity());
Cache.Org.getPartition('local.SbZero').put('z', 'v');
System.debug('zero get ' + Cache.Org.getPartition('local.SbZero').get('z'));
