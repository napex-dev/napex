// Location.getDistance with a unit that is neither mi nor km: refused with an exception no catch block takes.
System.debug('before');
Location a = Location.newInstance(10.5, 20.5);
try { Location.getDistance(a, a, 'parsec'); System.debug('caught nothing'); } catch (Exception e) { System.debug('caught ' + e.getTypeName()); }
System.debug('after');
