HttpResponse r = new HttpResponse();
System.debug('A ' + r.getStatusCode() + ' ' + r.getStatus() + ' ' + r.getBody() + ' ' + r.getHeader('X') + ' ' + r.getHeaderKeys());
r.setStatusCode(201);
r.setStatus('Created');
r.setBody('{"ok":true}');
r.setHeader('Content-Type', 'application/json');
r.setHeader('X-One', '1');
System.debug('B ' + r.getStatusCode() + ' ' + r.getStatus() + ' ' + r.getBody());
System.debug('C ' + r.getHeader('Content-Type') + ' ' + r.getHeader('content-type') + ' ' + r.getHeader('nope'));
System.debug('D ' + r.getHeaderKeys().size() + ' ' + new Set<String>(r.getHeaderKeys()).contains('X-One'));
System.debug('E ' + r.toString());
System.debug('F ' + r.toString().length());
HttpResponse e = new HttpResponse();
System.debug('G ' + e.toString());
r.setHeader('X-One', '2');
System.debug('H ' + r.getHeader('X-One') + ' ' + r.getHeaderKeys().size());
try { r.setStatusCode(null); System.debug('I ok ' + r.getStatusCode()); } catch (Exception x) { System.debug('I ' + x.getTypeName() + ' ' + x.getMessage()); }
try { r.setBody(null); System.debug('J ok ' + r.getBody()); } catch (Exception x) { System.debug('J ' + x.getTypeName() + ' ' + x.getMessage()); }
