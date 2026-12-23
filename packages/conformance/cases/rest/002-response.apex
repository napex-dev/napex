RestResponse r = new RestResponse();
System.debug('A ' + r.statusCode + ' ' + r.responseBody + ' ' + r.headers);
System.debug('B ' + (r.headers == null));
r.statusCode = 201;
r.responseBody = Blob.valueOf('created');
System.debug('C ' + r.statusCode + ' ' + r.responseBody.toString() + ' ' + r.responseBody.size());
r.addHeader('Content-Type', 'text/plain');
r.addHeader('X-One', '1');
System.debug('D ' + r.headers + ' ' + r.headers.get('Content-Type') + ' ' + r.headers.get('content-type'));
r.addHeader('X-One', '2');
System.debug('E ' + r.headers.get('X-One') + ' ' + r.headers.size());
r.addHeader('', '');
System.debug('F ' + r.headers.size() + ' [' + r.headers.get('') + ']');
try { r.addHeader(null, 'v'); System.debug('G ok ' + r.headers.containsKey(null)); } catch (Exception x) { System.debug('G ' + x.getTypeName() + ' ' + x.getMessage()); }
try { r.addHeader('k', null); System.debug('H ok ' + r.headers.get('k')); } catch (Exception x) { System.debug('H ' + x.getTypeName() + ' ' + x.getMessage()); }
try { r.statusCode = null; System.debug('I ok ' + r.statusCode); } catch (Exception x) { System.debug('I ' + x.getTypeName() + ' ' + x.getMessage()); }
r.statusCode = -5;
System.debug('J ' + r.statusCode);
r.statusCode = 99999;
System.debug('K ' + r.statusCode);
r.responseBody = null;
System.debug('L ' + r.responseBody);
r.responseBody = Blob.valueOf('');
System.debug('M ' + r.responseBody.size() + ' [' + r.responseBody.toString() + ']');
System.debug('Q ' + new RestResponse().toString().startsWith('System.RestResponse'));
