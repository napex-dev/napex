RestRequest r = new RestRequest();
System.debug('A ' + r.httpMethod + ' ' + r.requestURI + ' ' + r.resourcePath + ' ' + r.remoteAddress + ' ' + r.requestBody);
System.debug('B ' + r.headers + ' ' + r.params);
System.debug('C ' + (r.headers == null) + ' ' + (r.params == null));
r.httpMethod = 'POST';
r.requestURI = '/Widgets/42';
r.resourcePath = '/services/apexrest/Widgets/*';
r.remoteAddress = '10.0.0.1';
r.requestBody = Blob.valueOf('{"a":1}');
System.debug('D ' + r.httpMethod + ' ' + r.requestURI + ' ' + r.resourcePath + ' ' + r.remoteAddress + ' ' + r.requestBody.toString() + ' ' + r.requestBody.size());
r.addHeader('Content-Type', 'application/json');
r.addHeader('X-One', '1');
r.addParameter('limit', '5');
r.addParameter('q', 'a b');
System.debug('E ' + r.headers + ' ' + r.params);
System.debug('F ' + r.headers.get('Content-Type') + ' ' + r.headers.get('content-type') + ' ' + r.params.get('limit'));
r.addHeader('X-One', '2');
r.addParameter('limit', '6');
System.debug('G ' + r.headers.get('X-One') + ' ' + r.params.get('limit') + ' ' + r.headers.size() + ' ' + r.params.size());
r.addHeader('', '');
r.addParameter('', '');
System.debug('H ' + r.headers.size() + ' ' + r.params.size() + ' [' + r.headers.get('') + ']');
try { r.addHeader(null, 'v'); System.debug('I ok ' + r.headers.containsKey(null)); } catch (Exception x) { System.debug('I ' + x.getTypeName() + ' ' + x.getMessage()); }
try { r.addHeader('k', null); System.debug('J ok ' + r.headers.get('k')); } catch (Exception x) { System.debug('J ' + x.getTypeName() + ' ' + x.getMessage()); }
try { r.addParameter(null, 'v'); System.debug('K ok ' + r.params.containsKey(null)); } catch (Exception x) { System.debug('K ' + x.getTypeName() + ' ' + x.getMessage()); }
try { r.addParameter('k', null); System.debug('L ok ' + r.params.get('k')); } catch (Exception x) { System.debug('L ' + x.getTypeName() + ' ' + x.getMessage()); }
r.requestBody = null;
r.httpMethod = null;
System.debug('M ' + r.requestBody + ' ' + r.httpMethod);
RestRequest c = new RestRequest();
System.debug('R ' + c.toString().startsWith('System.RestRequest') + ' ' + (c == new RestRequest()));
