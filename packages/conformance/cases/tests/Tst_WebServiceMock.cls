@IsTest
private class Tst_WebServiceMock {
    public class Stub {
        public String endpoint_x = 'https://stub.example.com/soap';
    }
    public class Req {
        public String name = 'req';
    }
    public class Resp {
        public String value = 'unset';
    }

    static String seen = '';

    public class Mock implements WebServiceMock {
        public void doInvoke(Object stub, Object request, Map<String, Object> response, String endpoint, String soapAction, String requestName, String responseNS, String responseName, String responseType) {
            Resp r = new Resp();
            r.value = 'from mock';
            response.put('response_x', r);
            seen = (stub instanceof Stub) + '|' + (request instanceof Req) + '|' + endpoint + '|' + soapAction + '|' + requestName + '|' + responseNS + '|' + responseName + '|' + responseType + '|' + response.size();
        }
    }

    public class OtherMock implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) { return new HttpResponse(); }
    }

    @IsTest
    static void mockGetsTheArguments() {
        Test.setMock(WebServiceMock.class, new Mock());
        Map<String, Resp> responses = new Map<String, Resp>();
        WebServiceCallout.invoke(new Stub(), new Req(), responses, new String[]{ 'ep', 'sa', 'rq', 'rqns', 'ns', 'rn', 'Tst_WebServiceMock.Resp' });
        System.assertEquals('x', seen + ' => ' + responses.size() + ' ' + responses.get('response_x').value);
    }

    @IsTest
    static void noMockSet() {
        Map<String, Resp> responses = new Map<String, Resp>();
        WebServiceCallout.invoke(new Stub(), new Req(), responses, new String[]{ 'ep', 'sa', 'rq', 'rqns', 'ns', 'rn', 'Tst_WebServiceMock.Resp' });
    }

    @IsTest
    static void shortInfoArray() {
        Test.setMock(WebServiceMock.class, new Mock());
        Map<String, Resp> responses = new Map<String, Resp>();
        WebServiceCallout.invoke(new Stub(), new Req(), responses, new String[]{ 'ep', 'sa' });
    }

    @IsTest
    static void mockOfTheWrongKind() {
        Test.setMock(WebServiceMock.class, new OtherMock());
    }

    @IsTest
    static void nullMock() {
        Test.setMock(WebServiceMock.class, null);
    }

    @IsTest
    static void httpMockDoesNotAnswerAWebService() {
        Test.setMock(HttpCalloutMock.class, new OtherMock());
        Map<String, Resp> responses = new Map<String, Resp>();
        WebServiceCallout.invoke(new Stub(), new Req(), responses, new String[]{ 'ep', 'sa', 'rq', 'rqns', 'ns', 'rn', 'Tst_WebServiceMock.Resp' });
    }

    @IsTest
    static void nullArguments() {
        Test.setMock(WebServiceMock.class, new Mock());
        WebServiceCallout.invoke(null, null, null, null);
    }

    @IsTest
    static void mockReplacedByAnother() {
        Test.setMock(WebServiceMock.class, new Mock());
        Test.setMock(WebServiceMock.class, new Mock());
        Map<String, Resp> responses = new Map<String, Resp>();
        WebServiceCallout.invoke(new Stub(), new Req(), responses, new String[]{ 'ep', 'sa', 'rq', 'rqns', 'ns', 'rn', 'Tst_WebServiceMock.Resp' });
        System.assertEquals(1, responses.size());
    }

    @IsTest
    static void countsAsACallout() {
        Test.setMock(WebServiceMock.class, new Mock());
        Map<String, Resp> responses = new Map<String, Resp>();
        WebServiceCallout.invoke(new Stub(), new Req(), responses, new String[]{ 'ep', 'sa', 'rq', 'rqns', 'ns', 'rn', 'Tst_WebServiceMock.Resp' });
        System.assertEquals('x', Limits.getCallouts() + '/' + Limits.getLimitCallouts());
    }
}
