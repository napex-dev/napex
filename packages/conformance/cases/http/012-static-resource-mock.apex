// The static resource mocks answering a direct call of respond, outside a test.
StaticResourceCalloutMock m = new StaticResourceCalloutMock();
m.setStaticResource('Sb_Mock_Text');
m.setStatusCode(200);
HttpRequest req = new HttpRequest();
req.setEndpoint('https://x.test');
HttpResponse r = m.respond(req);
System.debug(r.getBody().replace('\n', '\\n'));
System.debug(r.getStatusCode() + ' ' + r.getStatus() + ' ' + r.getHeaderKeys() + ' ' + r.getHeader('Content-Type'));
MultiStaticResourceCalloutMock mm = new MultiStaticResourceCalloutMock();
mm.setStaticResource('https://x.test', 'Sb_Mock_Text');
System.debug(mm.respond(req).getHeader('Content-Type'));
System.debug(Limits.getCallouts() + ' ' + Limits.getQueries() + ' ' + Limits.getQueryRows());
System.debug(String.valueOf(m).startsWith('StaticResourceCalloutMock:['));
req.setEndpoint('https://none.test');
try { mm.respond(req); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { new StaticResourceCalloutMock().respond(req); System.debug('ok'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
