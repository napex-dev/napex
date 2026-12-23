List<OrgLimit> all = OrgLimits.getAll();
System.debug('count=' + all.size());
for (OrgLimit l : all) {
    System.debug(l.getName() + ' limit=' + l.getLimit());
}
Map<String, OrgLimit> m = OrgLimits.getMap();
System.debug('mapSize=' + m.size());
System.debug('mapKeys=' + new List<String>(m.keySet()));
System.debug('sameAsList=' + (m.size() == all.size()));
OrgLimit first = all[0];
System.debug('first=' + first.getName());
System.debug('mapGet=' + m.get(first.getName()).getLimit());
System.debug('lowercase=' + m.containsKey(first.getName().toLowerCase()));
System.debug('missing=' + m.get('NoSuchLimit'));
System.debug('type=' + first);
