// variant: platform-cache
// getCapacity of a partition with capacity, empty and after storing; whether an earlier anonymous run's keys are still there.
Cache.OrgPartition p = Cache.Org.getPartition('local.SbCache');
System.debug('keys at start ' + p.getKeys());
System.debug('capacity empty ' + p.getCapacity());
p.put('a', 'x'.repeat(50000));
p.put('b', 'x'.repeat(50000));
System.debug('capacity after 100 KB ' + p.getCapacity());
Cache.SessionPartition s = Cache.Session.getPartition('local.SbCache');
System.debug('session keys at start ' + s.getKeys());
s.put('a', 'x'.repeat(50000));
System.debug('session capacity after 50 KB ' + s.getCapacity());
System.debug('is Double ' + ((Object) p.getCapacity() instanceof Double));
