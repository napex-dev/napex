// What StaticResourceCalloutMock and MultiStaticResourceCalloutMock answer a callout with, printed in each method's assertion.
@IsTest
private class Tst_StaticResourceMock {
    static List<String> log = new List<String>();

    static void done() {
        System.assert(false, 'R: ' + String.join(log, ' | '));
    }

    static HttpRequest get(String endpoint) {
        HttpRequest req = new HttpRequest();
        req.setEndpoint(endpoint);
        req.setMethod('GET');
        return req;
    }

    static String show(HttpResponse r) {
        List<String> keys = r.getHeaderKeys();
        List<String> headers = new List<String>();
        for (String k : keys) headers.add(k + '=' + r.getHeader(k));
        String body;
        try {
            body = String.valueOf(r.getBody()).replace('\n', '\\n');
        } catch (Exception e) {
            body = e.getTypeName() + ': ' + e.getMessage();
        }
        return r.getStatusCode() + ' ' + r.getStatus() + ' [' + body + '] hex=' + EncodingUtil.convertToHex(r.getBodyAsBlob()) + ' ' + headers + ' ct=' + r.getHeader('Content-Type') + '/' + r.getHeader('content-type');
    }

    static void send(String label, HttpCalloutMock mock, String endpoint) {
        try {
            Test.setMock(HttpCalloutMock.class, mock);
            log.add(label + ': ' + show(new Http().send(get(endpoint))));
        } catch (Exception e) {
            log.add(label + ': ' + e.getTypeName() + ': ' + e.getMessage() + ' @' + e.getLineNumber());
        }
    }

    static StaticResourceCalloutMock one(String name) {
        StaticResourceCalloutMock m = new StaticResourceCalloutMock();
        m.setStaticResource(name);
        return m;
    }

    @IsTest
    static void bare() {
        send('A unset', new StaticResourceCalloutMock(), 'https://x.test');
        StaticResourceCalloutMock m = new StaticResourceCalloutMock();
        m.setStatusCode(201);
        m.setStatus('Made');
        m.setHeader('X-A', '1');
        send('B no resource', m, 'https://x.test');
        send('C only resource', one('Sb_Mock_Text'), 'https://x.test');
        done();
    }

    @IsTest
    static void full() {
        StaticResourceCalloutMock m = one('Sb_Npsp_Text');
        m.setStatusCode(201);
        m.setStatus('Made');
        m.setHeader('X-A', '1');
        m.setHeader('x-a', '2');
        m.setHeader('X-B', '3');
        send('A', m, 'https://x.test');
        m.setStaticResource('Sb_Mock_Text');
        m.setStatusCode(500);
        send('B changed', m, 'https://y.test');
        done();
    }

    @IsTest
    static void contentTypes() {
        send('bytes', one('Sb_Mock_Bytes'), 'https://x.test');
        send('latin', one('Sb_Mock_Latin'), 'https://x.test');
        send('empty', one('Sb_Mock_Empty'), 'https://x.test');
        send('lower name', one('sb_mock_text'), 'https://x.test');
        done();
    }

    @IsTest
    static void contentTypeOverride() {
        StaticResourceCalloutMock m = one('Sb_Mock_Text');
        m.setHeader('Content-Type', 'application/x-mine');
        send('same case', m, 'https://x.test');
        StaticResourceCalloutMock n = new StaticResourceCalloutMock();
        n.setHeader('content-type', 'application/x-lower');
        n.setStaticResource('Sb_Mock_Text');
        send('lower, before resource', n, 'https://x.test');
        done();
    }

    @IsTest
    static void missingResource() {
        StaticResourceCalloutMock m = new StaticResourceCalloutMock();
        try {
            m.setStaticResource('Sb_NoSuch');
            log.add('set ok');
        } catch (Exception e) {
            log.add('set: ' + e.getTypeName() + ': ' + e.getMessage());
        }
        send('A missing', m, 'https://x.test');
        log.add('callouts=' + Limits.getCallouts());
        MultiStaticResourceCalloutMock mm = new MultiStaticResourceCalloutMock();
        try {
            mm.setStaticResource('https://x.test', 'Sb_NoSuch');
            mm.setStaticResource('https://y.test', 'Sb_Mock_Text');
            log.add('multi set ok');
        } catch (Exception e) {
            log.add('multi set: ' + e.getTypeName() + ': ' + e.getMessage());
        }
        send('B other endpoint', mm, 'https://y.test');
        send('C missing', mm, 'https://x.test');
        done();
    }

    @IsTest
    static void nullArgs() {
        StaticResourceCalloutMock m = one('Sb_Mock_Text');
        try { m.setStatus(null); log.add('status ok'); } catch (Exception e) { log.add('status: ' + e.getTypeName() + ': ' + e.getMessage()); }
        try { m.setStatusCode(null); log.add('code ok'); } catch (Exception e) { log.add('code: ' + e.getTypeName() + ': ' + e.getMessage()); }
        try { m.setHeader(null, 'v'); log.add('hname ok'); } catch (Exception e) { log.add('hname: ' + e.getTypeName() + ': ' + e.getMessage()); }
        try { m.setHeader('X-N', null); log.add('hvalue ok'); } catch (Exception e) { log.add('hvalue: ' + e.getTypeName() + ': ' + e.getMessage()); }
        send('A', m, 'https://x.test');
        StaticResourceCalloutMock n = new StaticResourceCalloutMock();
        try { n.setStaticResource(null); log.add('res ok'); } catch (Exception e) { log.add('res: ' + e.getTypeName() + ': ' + e.getMessage()); }
        send('B null resource', n, 'https://x.test');
        StaticResourceCalloutMock o = one('Sb_Mock_Text');
        try { o.setStaticResource(''); log.add('empty ok'); } catch (Exception e) { log.add('empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
        send('C empty resource', o, 'https://x.test');
        done();
    }

    @IsTest
    static void direct() {
        StaticResourceCalloutMock m = one('Sb_Mock_Text');
        HttpResponse a = m.respond(get('https://x.test'));
        HttpResponse b = m.respond(null);
        a.setBody('changed');
        log.add(String.valueOf(a === b) + ' ' + show(b) + ' callouts=' + Limits.getCallouts());
        Object o = m;
        log.add('is=' + (o instanceof HttpCalloutMock));
        log.add('queries=' + Limits.getQueries() + ' rows=' + Limits.getQueryRows() + ' dml=' + Limits.getDmlStatements());
        Test.setMock(HttpCalloutMock.class, m);
        new Http().send(get('https://x.test'));
        log.add('after send queries=' + Limits.getQueries() + ' rows=' + Limits.getQueryRows() + ' callouts=' + Limits.getCallouts());
        done();
    }

    @IsTest
    static void endpoints() {
        MultiStaticResourceCalloutMock m = new MultiStaticResourceCalloutMock();
        m.setStaticResource('https://x.test/a', 'Sb_Mock_Text');
        m.setStaticResource('https://x.test/b', 'Sb_Npsp_Text');
        m.setStaticResource('callout:Nc/p', 'Sb_Mock_Bytes');
        m.setStatusCode(202);
        m.setStatus('Taken');
        m.setHeader('X-A', '1');
        send('a', m, 'https://x.test/a');
        send('b', m, 'https://x.test/b');
        send('named', m, 'callout:Nc/p');
        send('none', m, 'https://x.test/c');
        send('upper', m, 'https://X.TEST/a');
        send('query', m, 'https://x.test/a?q=1');
        send('slash', m, 'https://x.test/a/');
        send('prefix', m, 'https://x.test');
        send('empty', m, '');
        send('space', m, 'https://x.test/a ');
        log.add('callouts=' + Limits.getCallouts());
        done();
    }

    @IsTest
    static void multiEdges() {
        send('unset', new MultiStaticResourceCalloutMock(), 'https://x.test');
        MultiStaticResourceCalloutMock m = new MultiStaticResourceCalloutMock();
        m.setStaticResource('https://x.test', 'Sb_Npsp_Text');
        m.setStaticResource('https://x.test', 'Sb_Mock_Text');
        send('replaced, no status', m, 'https://x.test');
        try { m.setStaticResource(null, 'Sb_Mock_Text'); log.add('null endpoint ok'); } catch (Exception e) { log.add('null endpoint: ' + e.getTypeName() + ': ' + e.getMessage()); }
        try { m.setStaticResource('https://n.test', null); log.add('null resource ok'); } catch (Exception e) { log.add('null resource: ' + e.getTypeName() + ': ' + e.getMessage()); }
        send('null resource send', m, 'https://n.test');
        m.setStaticResource('', 'Sb_Mock_Text');
        send('empty endpoint', m, '');
        done();
    }

    @IsTest
    static void uncaughtNone() {
        MultiStaticResourceCalloutMock m = new MultiStaticResourceCalloutMock();
        m.setStaticResource('https://x.test/a', 'Sb_Mock_Text');
        Test.setMock(HttpCalloutMock.class, m);
        new Http().send(get('https://x.test/none'));
    }

    @IsTest
    static void uncaughtMissing() {
        Test.setMock(HttpCalloutMock.class, one('Sb_NoSuch'));
        new Http().send(get('https://x.test'));
    }
}
