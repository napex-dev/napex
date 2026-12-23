HttpRequest r = new HttpRequest();
System.debug('A ' + r.getCompressed());
r.setCompressed(true);
System.debug('B ' + r.getCompressed());
r.setCompressed(false);
System.debug('C ' + r.getCompressed());
try { r.setCompressed(null); System.debug('D ok ' + r.getCompressed()); } catch (Exception e) { System.debug('D ' + e.getTypeName() + ' ' + e.getMessage()); }
HttpRequest c = new HttpRequest();
c.setCompressed(true);
System.debug('E ' + c.getCompressed());
