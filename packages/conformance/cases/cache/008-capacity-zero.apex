// The capacity a partition with none reports.
Cache.OrgPartition o = Cache.Org.getPartition('local.SbZero');
Object cap = o.getCapacity();
System.debug('org capacity ' + cap);
System.debug('org capacity is Integer ' + (cap instanceof Integer));
System.debug('org capacity is Double ' + (cap instanceof Double));
System.debug('org capacity == 0 ' + (o.getCapacity() == 0));
Cache.SessionPartition s = Cache.Session.getPartition('local.SbZero');
Object scap = s.getCapacity();
System.debug('session capacity ' + scap);
System.debug('session capacity is Integer ' + (scap instanceof Integer));
System.debug('session capacity is Double ' + (scap instanceof Double));
