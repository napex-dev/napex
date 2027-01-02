// A second round on the static resource mocks: the response object, half a status, the decoding of the body and requests without an endpoint.
@IsTest
private class Tst_StaticResourceMockMore {
    static List<String> log = new List<String>();

    static void done() {
        System.assert(false, 'R: ' + String.join(log, ' | '));
    }

    static HttpRequest get(String endpoint) {
        HttpRequest req = new HttpRequest();
        req.setEndpoint(endpoint);
        return req;
    }

    static String brief(HttpResponse r) {
        return r.getStatusCode() + ' ' + r.getStatus() + ' [' + r.getBody() + '] ' + r.getHeaderKeys();
    }

    static StaticResourceCalloutMock one(String name) {
        StaticResourceCalloutMock m = new StaticResourceCalloutMock();
        m.setStaticResource(name);
        return m;
    }

    static void attempt(String label, HttpCalloutMock m, HttpRequest req) {
        try {
            log.add(label + ': ' + brief(m.respond(req)));
        } catch (Exception e) {
            log.add(label + ': ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }

    @IsTest
    static void halfStatus() {
        StaticResourceCalloutMock m = one('Sb_Mock_Empty');
        m.setStatusCode(404);
        attempt('code only', m, get('https://x.test'));
        StaticResourceCalloutMock n = one('Sb_Mock_Empty');
        n.setStatus('Nope');
        attempt('status only', n, get('https://x.test'));
        done();
    }

    @IsTest
    static void sameResponse() {
        StaticResourceCalloutMock m = one('Sb_Mock_Bom');
        Test.setMock(HttpCalloutMock.class, m);
        HttpResponse a = new Http().send(get('https://x.test'));
        a.setBody('changed');
        a.setStatusCode(1);
        a.setStatus('s');
        a.setHeader('R', '1');
        HttpResponse b = new Http().send(get('https://x.test'));
        log.add((a === b) + ' a=' + brief(a) + ' b=' + brief(b));
        b.setHeader('S', '2');
        m.setHeader('M', '3');
        HttpResponse c = m.respond(get('https://x.test'));
        log.add((b === c) + ' ' + brief(c));
        MultiStaticResourceCalloutMock mm = new MultiStaticResourceCalloutMock();
        mm.setStaticResource('https://x.test/a', 'Sb_Mock_Bom');
        mm.setStaticResource('https://x.test/b', 'Sb_Mock_Text');
        HttpResponse d = mm.respond(get('https://x.test/a'));
        d.setHeader('D', '4');
        HttpResponse e = mm.respond(get('https://x.test/b'));
        log.add((d === e) + ' d=' + brief(d).replace('\n', '\\n') + ' e=' + brief(e).replace('\n', '\\n'));
        done();
    }

    @IsTest
    static void failedThenFine() {
        StaticResourceCalloutMock m = one('Sb_Mock_Bom');
        attempt('ok', m, get('https://x.test'));
        m.setStaticResource('Sb_NoSuch');
        attempt('missing', m, get('https://x.test'));
        done();
    }

    static String codes(String name) {
        HttpResponse r = one(name).respond(get('https://x.test'));
        List<Integer> points = new List<Integer>();
        for (Integer i = 0; i < r.getBody().length(); i++) points.add(r.getBody().charAt(i));
        String text;
        try {
            text = 'ok ' + r.getBodyAsBlob().toString().length();
        } catch (Exception e) {
            text = e.getTypeName() + ': ' + e.getMessage();
        }
        return name + ' ' + points + ' bytes=' + r.getBodyAsBlob().size() + ' blobText=' + text;
    }

    @IsTest
    static void decoding() {
        log.add(codes('Sb_Mock_Bytes'));
        log.add(codes('Sb_Mock_Latin'));
        log.add(codes('Sb_Mock_Bom'));
        done();
    }

    @IsTest
    static void noEndpoint() {
        MultiStaticResourceCalloutMock m = new MultiStaticResourceCalloutMock();
        m.setStaticResource('https://x.test', 'Sb_Mock_Bom');
        attempt('no endpoint', m, new HttpRequest());
        attempt('null request', m, null);
        m.setStaticResource(null, 'Sb_Mock_Bom');
        attempt('null key, no endpoint', m, new HttpRequest());
        attempt('null key, null request', m, null);
        attempt('one, no endpoint', one('Sb_Mock_Bom'), new HttpRequest());
        MultiStaticResourceCalloutMock n = new MultiStaticResourceCalloutMock();
        try { n.setStatus(null); log.add('status ok'); } catch (Exception e) { log.add('status: ' + e.getMessage()); }
        try { n.setStatusCode(null); log.add('code ok'); } catch (Exception e) { log.add('code: ' + e.getMessage()); }
        try { n.setHeader(null, 'v'); log.add('hname ok'); } catch (Exception e) { log.add('hname: ' + e.getMessage()); }
        try { n.setHeader('h', null); log.add('hvalue ok'); } catch (Exception e) { log.add('hvalue: ' + e.getMessage()); }
        done();
    }

    @IsTest
    static void printed() {
        StaticResourceCalloutMock m = one('Sb_Mock_Bom');
        log.add(String.valueOf(m).replaceAll('@[0-9a-f]+', '@X'));
        MultiStaticResourceCalloutMock mm = new MultiStaticResourceCalloutMock();
        log.add(String.valueOf(mm));
        log.add((m == one('Sb_Mock_Bom')) + ' ' + (mm == new MultiStaticResourceCalloutMock()));
        done();
    }

    static void trace(String label, HttpCalloutMock m, HttpRequest req) {
        try {
            m.respond(req);
        } catch (Exception e) {
            log.add(label + ': ' + e.getLineNumber() + ' ' + e.getStackTraceString().replace('\n', ' / '));
        }
    }

    @IsTest
    static void traces() {
        trace('one', new StaticResourceCalloutMock(), get('https://x.test'));
        trace('multi', new MultiStaticResourceCalloutMock(), get('https://x.test'));
        trace('multi, null request', new MultiStaticResourceCalloutMock(), null);
        done();
    }

    @IsTest
    static void markInBlob() {
        Blob b = EncodingUtil.convertFromHex('efbbbf6162');
        HttpResponse r = new HttpResponse();
        r.setBodyAsBlob(b);
        HttpRequest q = new HttpRequest();
        q.setBodyAsBlob(b);
        log.add(b.toString().length() + ' ' + r.getBody().length() + ' ' + EncodingUtil.convertToHex(r.getBodyAsBlob()) + ' ' + q.getBody().length() + ' ' + EncodingUtil.convertToHex(q.getBodyAsBlob()));
        done();
    }
}
