// getPartition of a name no partition has, or that is not a name.
for (String name : new List<String>{'local.SbNope', 'SbNope', 'SbZero', 'local.sbzero', '', null, 'a-b', 'local.SbZero.extra'}) {
  try { Cache.OrgPartition p = Cache.Org.getPartition(name); System.debug('org [' + name + '] ' + p.getName()); } catch (Exception e) { System.debug('org [' + name + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
  try { Cache.SessionPartition p = Cache.Session.getPartition(name); System.debug('session [' + name + '] ' + p.getName()); } catch (Exception e) { System.debug('session [' + name + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
}
try { Cache.Org.OrgCacheException x = new Cache.Org.OrgCacheException('boom'); System.debug(x.getTypeName() + ' ' + x.getMessage()); throw x; } catch (Cache.Org.OrgCacheException e) { System.debug('caught ' + e.getTypeName()); }
try { throw new Cache.Session.SessionCacheException('boom'); } catch (Cache.Session.SessionCacheException e) { System.debug('caught ' + e.getTypeName()); }
Object o = new Cache.Org.OrgCacheException('x');
System.debug(o instanceof Exception);
System.debug(o instanceof Cache.Session.SessionCacheException);
try { throw new Cache.InvalidParamException('bad'); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { throw new Cache.ItemSizeLimitExceededException('big'); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { throw new Cache.BulkApiKeysLimitExceededException('many'); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { throw new Cache.Session.SessionCacheNoSessionException('none'); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
