// variant: platform-cache
// Values that do not compress, put up to near the capacity of each cache type, are all held.
Cache.OrgPartition p = Cache.Org.getPartition('local.SbCache');
for (String k : p.getKeys()) p.remove(k);
Cache.SessionPartition s = Cache.Session.getPartition('local.SbCache');
for (String k : s.getKeys()) s.remove(k);
for (Integer n = 1; n <= 12; n++) {
    List<String> parts = new List<String>();
    for (Integer i = 0; i < 2400; i++) parts.add(EncodingUtil.base64Encode(Crypto.generateAesKey(256)).substring(0, 43));
    String value = String.join(parts, '').left(100000);
    p.put('k' + n, value);
    if (n <= 6) s.put('k' + n, value);
}
System.debug('org keys ' + p.getKeys().size());
System.debug('session keys ' + s.getKeys().size());
for (String k : p.getKeys()) p.remove(k);
for (String k : s.getKeys()) s.remove(k);
