// A web service callout before and after Test.startTest, after a @TestSetup that saves.
@IsTest
private class Tst_CalloutSetupWebService {
    public class Stub {
        public String endpoint_x = 'https://stub.example.com/soap';
    }
    public class Req {
        public String name = 'req';
    }
    public class Resp {
        public String value = 'unset';
    }
    public class Mock implements WebServiceMock {
        public void doInvoke(Object stub, Object request, Map<String, Object> response, String endpoint, String soapAction, String requestName, String responseNS, String responseName, String responseType) {
            response.put('response_x', new Resp());
        }
    }

    static String callout(String cls) {
        try {
            WebServiceCallout.invoke(new Stub(), new Req(), new Map<String, Resp>(), new String[]{ 'ep', 'sa', 'rq', 'rqns', 'ns', 'rn', cls + '.Resp' });
            return 'sent ' + Limits.getCallouts();
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    @TestSetup
    static void makeData() {
        insert new Account(Name = 'a');
    }

    @IsTest
    static void beforeStartTest() {
        Test.setMock(WebServiceMock.class, new Mock());
        System.assert(false, 'R: ' + callout('Tst_CalloutSetupWebService'));
    }

    @IsTest
    static void insideStartTest() {
        Test.setMock(WebServiceMock.class, new Mock());
        Test.startTest();
        System.assert(false, 'R: ' + callout('Tst_CalloutSetupWebService'));
    }

    @IsTest
    static void afterStopTest() {
        Test.setMock(WebServiceMock.class, new Mock());
        Test.startTest();
        Test.stopTest();
        System.assert(false, 'R: ' + callout('Tst_CalloutSetupWebService'));
    }
}
