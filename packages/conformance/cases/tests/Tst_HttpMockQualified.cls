@IsTest
private class Tst_HttpMockQualified {
    // A class of the same name, so that System.HttpCalloutMock.class must be written qualified.
    public class HttpCalloutMock {}

    public virtual class Fluent implements System.HttpCalloutMock {
        Integer code = 200;
        String body = '';
        public Fluent setStatusCode(Integer c) {
            code = c;
            return this;
        }
        public Fluent setResponseBody(String b) {
            body = b;
            return this;
        }
        public System.HttpResponse respond(System.HttpRequest req) {
            System.HttpResponse res = new System.HttpResponse();
            res.setStatusCode(code);
            res.setBody(body + ' ' + req.getCompressed());
            return res;
        }
    }

    @IsTest
    static void qualifiedSetMock() {
        System.Test.setMock(System.HttpCalloutMock.class, new Fluent().setStatusCode(201).setResponseBody('hi'));
        System.HttpRequest req = new System.HttpRequest();
        req.setEndpoint('callout:Foo');
        req.setMethod('GET');
        req.setCompressed(true);
        System.HttpResponse res = new System.Http().send(req);
        System.Assert.areEqual(201, res.getStatusCode());
        System.Assert.areEqual('hi true', res.getBody());
    }

    @IsTest
    static void qualifiedSetMockInStartTest() {
        System.Test.setMock(System.HttpCalloutMock.class, new Fluent().setResponseBody('x'));
        System.Test.startTest();
        System.HttpRequest req = new System.HttpRequest();
        req.setEndpoint('callout:Foo');
        req.setMethod('GET');
        System.HttpResponse res = new System.Http().send(req);
        System.Test.stopTest();
        System.Assert.areEqual('x false', res.getBody());
    }
}
