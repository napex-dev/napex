// Location.newInstance with a longitude outside -180 to 180: refused with an exception no catch block takes.
System.debug('before');
try { Location.newInstance(0, 181); System.debug('caught nothing'); } catch (Exception e) { System.debug('caught ' + e.getTypeName()); }
System.debug('after');
