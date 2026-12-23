// The order HttpResponse.getHeaderKeys lists the keys in, for keys set in different orders, and the order a Map<String, String> iterates and prints in.
HttpResponse a = new HttpResponse();
a.setHeader('someKey', '1');
a.setHeader('anotherKey', '2');
System.debug('a ' + a.getHeaderKeys());
HttpResponse b = new HttpResponse();
for (String k : new List<String>{ 'Content-Type', 'Accept', 'X-Request-Id', 'Authorization', 'Cache-Control', 'etag', 'Zed', 'alpha', 'Beta' }) b.setHeader(k, 'v');
System.debug('b ' + b.getHeaderKeys());
HttpResponse c = new HttpResponse();
for (String k : new List<String>{ 'k1', 'k2', 'k3', 'k10', 'k20', 'k30' }) c.setHeader(k, 'v');
System.debug('c ' + c.getHeaderKeys());

Map<String, String> m = new Map<String, String>();
for (String k : new List<String>{ 'someKey', 'anotherKey' }) m.put(k, k);
System.debug('m keys ' + new List<String>(m.keySet()));
System.debug('m values ' + m.values());
for (String k : m.keySet()) System.debug('m loop ' + k);
System.debug('m ' + m);
Map<String, String> n = new Map<String, String>();
for (String k : new List<String>{ 'Content-Type', 'Accept', 'X-Request-Id', 'Authorization', 'Cache-Control', 'etag', 'Zed', 'alpha', 'Beta' }) n.put(k, k);
System.debug('n keys ' + new List<String>(n.keySet()));
System.debug('n values ' + n.values());
System.debug('n ' + n);
System.debug('n json ' + JSON.serialize(n));
Set<String> s = new Set<String>{ 'someKey', 'anotherKey', 'Zed', 'alpha', 'Beta' };
System.debug('s keys ' + new List<String>(s));

RestResponse r = new RestResponse();
r.addHeader('someKey', '1');
r.addHeader('anotherKey', '2');
r.addHeader('Zed', '3');
System.debug('r keys ' + new List<String>(r.headers.keySet()));
