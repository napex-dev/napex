// What a StaticResourceCalloutMock prints without a resource, and with one named null or the empty text.
String shown(Object mock) { return String.valueOf(mock).replaceAll('@[0-9a-f]+', '@X'); }
StaticResourceCalloutMock m = new StaticResourceCalloutMock();
System.debug(shown(m));
m.setStaticResource(null);
System.debug('null ' + shown(m));
m.setStaticResource('');
System.debug('empty ' + shown(m));
m.setStaticResource('Sb_NoSuch');
System.debug('missing ' + shown(m));
