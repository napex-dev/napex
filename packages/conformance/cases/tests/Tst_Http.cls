@IsTest
private class Tst_Http {
    class Ok implements HttpCalloutMock {
        public Integer calls = 0;
        public HttpRequest last;
        public HttpResponse respond(HttpRequest req) {
            calls++;
            last = req;
            HttpResponse res = new HttpResponse();
            res.setStatusCode(200);
            res.setStatus('OK');
            res.setBody('echo ' + req.getMethod() + ' ' + req.getEndpoint());
            res.setHeader('X-Calls', String.valueOf(calls));
            return res;
        }
    }

    class Other implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) {
            HttpResponse res = new HttpResponse();
            res.setStatusCode(404);
            res.setBody('other');
            return res;
        }
    }

    class Boom implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) {
            throw new CalloutException('boom');
        }
    }

    class Nothing implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) {
            return null;
        }
    }

    class Inserts implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) {
            insert new Account(Name = 'in mock');
            return new HttpResponse();
        }
    }

    class MineException extends Exception {}

    class Custom implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) {
            throw new MineException('mine');
        }
    }

    static HttpRequest get(String endpoint) {
        HttpRequest req = new HttpRequest();
        req.setEndpoint(endpoint);
        req.setMethod('GET');
        return req;
    }

    @IsTest
    static void respondsFromMock() {
        Ok mock = new Ok();
        Test.setMock(HttpCalloutMock.class, mock);
        HttpResponse res = new Http().send(get('callout:Foo/bar'));
        System.assertEquals(200, res.getStatusCode());
        System.assertEquals('OK', res.getStatus());
        System.assertEquals('echo GET callout:Foo/bar', res.getBody());
        System.assertEquals('1', res.getHeader('X-Calls'));
        System.assertEquals(1, mock.calls);
        System.assertEquals('callout:Foo/bar', mock.last.getEndpoint());
        new Http().send(get('callout:Foo/baz'));
        System.assertEquals(2, mock.calls);
    }

    @IsTest
    static void secondMockReplaces() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.setMock(HttpCalloutMock.class, new Other());
        System.assertEquals(404, new Http().send(get('callout:Foo')).getStatusCode());
    }

    @IsTest
    static void mockInStartTest() {
        Ok mock = new Ok();
        Test.setMock(HttpCalloutMock.class, mock);
        Test.startTest();
        new Http().send(get('callout:Foo'));
        Test.stopTest();
        System.assertEquals(1, mock.calls);
    }

    @IsTest
    static void mockThrows() {
        Test.setMock(HttpCalloutMock.class, new Boom());
        try {
            new Http().send(get('callout:Foo'));
            System.assert(false, 'no throw');
        } catch (CalloutException e) {
            System.assertEquals('boom', e.getMessage());
        }
    }

    @IsTest
    static void mockThrowsCustom() {
        Test.setMock(HttpCalloutMock.class, new Custom());
        try {
            new Http().send(get('callout:Foo'));
            System.assert(false, 'no throw');
        } catch (MineException e) {
            System.assertEquals('mine', e.getMessage());
        }
    }

    @IsTest
    static void mockReturnsNull() {
        Test.setMock(HttpCalloutMock.class, new Nothing());
        HttpResponse res = new Http().send(get('callout:Foo'));
        System.assertEquals(null, res, 'a null response');
    }



    @IsTest
    static void mockReturnsNullCaught() {
        Test.setMock(HttpCalloutMock.class, new Nothing());
        try {
            new Http().send(get('callout:Foo'));
            System.assert(false, 'no throw');
        } catch (Exception e) {
            System.assertEquals('', 'caught ' + e.getTypeName());
        }
    }

    @IsTest
    static void mockReturnsNullFinally() {
        Test.setMock(HttpCalloutMock.class, new Nothing());
        try {
            new Http().send(get('callout:Foo'));
        } finally {
            throw new MineException('finally ran');
        }
    }

    @IsTest
    static void nullRequest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        new Http().send(null);
    }

    @IsTest
    static void nullEndpoint() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        new Http().send(new HttpRequest());
    }

    @IsTest
    static void nullMock() {
        Test.setMock(HttpCalloutMock.class, null);
    }

    @IsTest
    static void calloutAfterInsert() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        insert new Account(Name = 'a');
        try {
            new Http().send(get('callout:Foo'));
            System.assert(false, 'no throw');
        } catch (CalloutException e) {
            System.assertEquals('You have uncommitted work pending. Please commit or rollback before calling out', e.getMessage());
        }
    }

    @IsTest
    static void calloutAfterInsertInStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        insert new Account(Name = 'a');
        Test.startTest();
        new Http().send(get('callout:Foo'));
        Test.stopTest();
    }

    @IsTest
    static void insertAfterCallout() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        new Http().send(get('callout:Foo'));
        insert new Account(Name = 'after');
        System.assertEquals(1, [SELECT COUNT() FROM Account WHERE Name = 'after']);
    }

    @IsTest
    static void insertInMock() {
        Test.setMock(HttpCalloutMock.class, new Inserts());
        new Http().send(get('callout:Foo'));
        System.assertEquals(1, [SELECT COUNT() FROM Account WHERE Name = 'in mock']);
    }

    @IsTest
    static void queryThenCallout() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Integer n = [SELECT COUNT() FROM Account];
        new Http().send(get('callout:Foo'));
    }

    @IsTest
    static void limits() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.assertEquals(0, Limits.getCallouts(), 'before');
        new Http().send(get('callout:Foo'));
        new Http().send(get('callout:Foo'));
        System.assertEquals(2, Limits.getCallouts(), 'after two');
        System.assertEquals(100, Limits.getLimitCallouts());
    }

    @IsTest
    static void limitsAfterStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        new Http().send(get('callout:Foo'));
        Test.startTest();
        System.assertEquals(0, Limits.getCallouts(), 'in startTest');
        new Http().send(get('callout:Foo'));
        System.assertEquals(1, Limits.getCallouts(), 'one in startTest');
        Test.stopTest();
        System.assertEquals(1, Limits.getCallouts(), 'after stopTest');
    }

    @IsTest
    static void sameResponseObject() {
        Ok mock = new Ok();
        Test.setMock(HttpCalloutMock.class, mock);
        HttpResponse a = new Http().send(get('callout:Foo'));
        a.setBody('changed');
        HttpResponse b = new Http().send(get('callout:Foo'));
        System.assertEquals('echo GET callout:Foo', b.getBody());
    }

    @IsTest
    static void requestIdentity() {
        Ok mock = new Ok();
        Test.setMock(HttpCalloutMock.class, mock);
        HttpRequest req = get('callout:Foo');
        new Http().send(req);
        req.setEndpoint('changed');
        System.assertEquals('changed', mock.last.getEndpoint(), 'the mock got the same object');
    }

    @IsTest
    static void noMockCaught() {
        try {
            new Http().send(get('callout:Foo'));
            System.assert(false, 'no throw');
        } catch (Exception e) {
            System.assertEquals('System.TypeException', e.getTypeName());
            System.assertEquals('Methods defined as TestMethod do not support Web service callouts', e.getMessage());
        }
    }




    @IsTest
    static void noMockPlainUrlCaught() {
        try {
            new Http().send(get('https://example.com/x'));
            System.assert(false, 'no throw');
        } catch (Exception e) {
            System.assertEquals('System.TypeException Methods defined as TestMethod do not support Web service callouts', e.getTypeName() + ' ' + e.getMessage());
        }
    }

    @IsTest
    static void noMockAfterInsertCaught() {
        insert new Account(Name = 'a');
        try {
            new Http().send(get('callout:Foo'));
            System.assert(false, 'no throw');
        } catch (Exception e) {
            System.assertEquals('System.TypeException', e.getTypeName());
        }
    }

    @IsTest
    static void nullEndpointAfterInsert() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        insert new Account(Name = 'a');
        try {
            new Http().send(new HttpRequest());
            System.assert(false, 'no throw');
        } catch (Exception e) {
            System.assertEquals('System.CalloutException You have uncommitted work pending. Please commit or rollback before calling out', e.getTypeName() + ' ' + e.getMessage());
        }
    }

    @IsTest
    static void calloutAfterStopTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        insert new Account(Name = 'a');
        Test.startTest();
        Test.stopTest();
        new Http().send(get('callout:Foo'));
    }

    @IsTest
    static void insertInStartTestThenCallout() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        insert new Account(Name = 'a');
        try {
            new Http().send(get('callout:Foo'));
            System.assert(false, 'no throw');
        } catch (CalloutException e) {
            System.assertEquals('You have uncommitted work pending. Please commit or rollback before calling out', e.getMessage());
        }
        Test.stopTest();
    }

    @IsTest
    static void limitsCountFailures() {
        Test.setMock(HttpCalloutMock.class, new Boom());
        try { new Http().send(get('callout:Foo')); } catch (CalloutException e) { }
        System.assertEquals(1, Limits.getCallouts(), 'mock threw');
        try { new Http().send(null); } catch (NullPointerException e) { }
        System.assertEquals(2, Limits.getCallouts(), 'null request');
        Test.setMock(HttpCalloutMock.class, new Ok());
        insert new Account(Name = 'a');
        try { new Http().send(get('callout:Foo')); } catch (CalloutException e) { }
        System.assertEquals(2, Limits.getCallouts(), 'uncommitted is not counted');
    }

    @IsTest
    static void limitsCountNoMock() {
        try { new Http().send(get('callout:Foo')); } catch (TypeException e) { }
        System.assertEquals(0, Limits.getCallouts(), 'no mock');
    }

    @IsTest
    static void dmlAfterRollback() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Savepoint sp = Database.setSavepoint();
        insert new Account(Name = 'a');
        Database.rollback(sp);
        try {
            new Http().send(get('callout:Foo'));
            System.assert(false, 'no throw');
        } catch (CalloutException e) {
            System.assertEquals('All active Savepoints must be released before making callouts.', e.getMessage());
        }
    }

    @IsTest
    static void failedDmlThenCallout() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        try { insert new Account(); } catch (DmlException e) { }
        try {
            new Http().send(get('callout:Foo'));
            System.assert(false, 'no throw');
        } catch (CalloutException e) {
            System.assertEquals('You have uncommitted work pending. Please commit or rollback before calling out', e.getMessage());
        }
    }

    @IsTest
    static void queryOnlyThenCallout() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        List<Account> a = [SELECT Id FROM Account];
        new Http().send(get('callout:Foo'));
    }

    @IsTest
    static void savepointOnly() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Savepoint sp = Database.setSavepoint();
        try {
            new Http().send(get('callout:Foo'));
            System.assert(false, 'no throw');
        } catch (CalloutException e) {
            System.assertEquals('All active Savepoints must be released before making callouts.', e.getMessage());
        }
    }

    @IsTest
    static void savepointInStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Savepoint sp = Database.setSavepoint();
        Test.startTest();
        new Http().send(get('callout:Foo'));
        Test.stopTest();
    }

    @IsTest
    static void savepointThenStopTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Savepoint sp = Database.setSavepoint();
        Test.startTest();
        Test.stopTest();
        new Http().send(get('callout:Foo'));
    }

    @IsTest
    static void savepointSetInStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        try {
            new Http().send(get('callout:Foo'));
            System.assert(false, 'no throw');
        } catch (CalloutException e) {
            System.assertEquals('All active Savepoints must be released before making callouts.', e.getMessage());
        }
        Test.stopTest();
    }
}
