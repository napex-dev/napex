// Location.newInstance with a latitude outside -90 to 90: refused with an exception no catch block takes.
System.debug('before');
try { Location.newInstance(91, 0); System.debug('caught nothing'); } catch (Exception e) { System.debug('caught ' + e.getTypeName()); }
System.debug('after');
