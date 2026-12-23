// Location.newInstance with a null latitude: refused with an exception no catch block takes.
System.debug('before');
Double lat = null;
try { Location.newInstance(lat, 1.5); System.debug('caught nothing'); } catch (Exception e) { System.debug('caught ' + e.getTypeName()); }
System.debug('after');
