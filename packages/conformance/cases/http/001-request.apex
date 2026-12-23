HttpRequest r = new HttpRequest();
System.debug('A ' + r.getEndpoint() + ' ' + r.getMethod() + ' ' + r.getBody() + ' ' + r.getHeader('X'));
r.setEndpoint('callout:Foo/bar');
r.setMethod('post');
r.setBody('{"a":1}');
r.setHeader('Content-Type', 'application/json');
r.setHeader('Authorization', 'Bearer x');
r.setTimeout(60000);
System.debug('B ' + r.getEndpoint() + ' ' + r.getMethod() + ' ' + r.getBody());
System.debug('C ' + r.getHeader('Content-Type') + ' ' + r.getHeader('content-type') + ' ' + r.getHeader('Nope'));
System.debug('D ' + r.toString());
r.setHeader('Content-Type', 'text/plain');
System.debug('E ' + r.getHeader('Content-Type'));
try { r.setHeader('Content-Type', null); System.debug('F ok ' + r.getHeader('Content-Type')); } catch (Exception e) { System.debug('F ' + e.getTypeName() + ' ' + e.getMessage()); }
try { r.setHeader(null, 'x'); System.debug('F2 ok'); } catch (Exception e) { System.debug('F2 ' + e.getTypeName() + ' ' + e.getMessage()); }
HttpRequest n = new HttpRequest();
System.debug('G ' + n.toString());
r.setMethod('get');
System.debug('H ' + r.getMethod());
try { r.setEndpoint(null); System.debug('I ok ' + r.getEndpoint()); } catch (Exception e) { System.debug('I ' + e.getTypeName() + ' ' + e.getMessage()); }
try { r.setMethod(null); System.debug('J ok ' + r.getMethod()); } catch (Exception e) { System.debug('J ' + e.getTypeName() + ' ' + e.getMessage()); }
try { r.setBody(null); System.debug('K ok ' + r.getBody()); } catch (Exception e) { System.debug('K ' + e.getTypeName() + ' ' + e.getMessage()); }
