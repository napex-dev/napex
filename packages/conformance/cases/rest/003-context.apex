System.debug('A ' + RestContext.request + ' ' + RestContext.response);
RestRequest req = new RestRequest();
RestResponse res = new RestResponse();
req.httpMethod = 'GET';
req.requestURI = '/x';
RestContext.request = req;
RestContext.response = res;
System.debug('B ' + (RestContext.request === req) + ' ' + (RestContext.response === res));
req.httpMethod = 'PUT';
System.debug('C ' + RestContext.request.httpMethod);
res.statusCode = 404;
System.debug('D ' + RestContext.response.statusCode);
RestContext.response.addHeader('X', 'y');
System.debug('E ' + res.headers);
RestContext.request = null;
RestContext.response = null;
System.debug('F ' + RestContext.request + ' ' + RestContext.response);
try { System.debug('G ' + RestContext.request.httpMethod); } catch (Exception x) { System.debug('G ' + x.getTypeName() + ' ' + x.getMessage()); }
try { RestContext.response.addHeader('a', 'b'); } catch (Exception x) { System.debug('H ' + x.getTypeName() + ' ' + x.getMessage()); }
RestContext.request = new RestRequest();
RestContext.request = new RestRequest();
System.debug('I ' + RestContext.request.httpMethod);
