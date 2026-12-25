// variant: platform-cache
// A value put with the shortest time to live is there before it has passed and gone after, in a later transaction; one put without stays.
Cache.OrgPartition p = Cache.Org.getPartition('local.SbCache');
p.remove('brief');
p.remove('kept');
p.put('brief', 'v', 300);
p.put('kept', 'v');
System.debug(p.get('brief') + ' ' + p.contains('brief'));
// next transaction
Cache.OrgPartition p = Cache.Org.getPartition('local.SbCache');
System.debug('before: ' + p.get('brief') + ' ' + p.contains('brief') + ' ' + p.getKeys().contains('brief'));
// next transaction after 330 seconds
Cache.OrgPartition p = Cache.Org.getPartition('local.SbCache');
System.debug('after: ' + p.get('brief') + ' ' + p.contains('brief') + ' ' + p.getKeys().contains('brief'));
System.debug('kept: ' + p.get('kept') + ' ' + p.contains('kept'));
p.remove('kept');
