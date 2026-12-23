// Cache.Visibility and the fully qualified names (static methods of Cache.Partition).
System.debug(Cache.Visibility.values());
System.debug(Cache.Visibility.NAMESPACE);
System.debug(Cache.Visibility.ALL.name());
System.debug(Cache.Visibility.NAMESPACE.ordinal());
System.debug(Cache.Visibility.ALL == Cache.Visibility.valueOf('ALL'));
System.debug(Cache.Partition.createFullyQualifiedKey('ns', 'part', 'key'));
System.debug(Cache.Partition.createFullyQualifiedPartition('ns', 'part'));
try { System.debug(Cache.Partition.createFullyQualifiedKey('ns', 'part', null)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Cache.Partition.createFullyQualifiedKey(null, 'part', 'key')); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(Cache.Partition.createFullyQualifiedPartition('ns', '')); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug(Cache.OrgPartition.createFullyQualifiedKey('ns', 'part', 'key'));
System.debug(Cache.SessionPartition.createFullyQualifiedPartition('ns', 'part'));
