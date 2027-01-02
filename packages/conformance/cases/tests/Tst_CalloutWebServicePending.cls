// A web service callout after the test method's own DML or savepoint.
@IsTest
private class Tst_CalloutWebServicePending {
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

    @IsTest
    static void afterInsert() {
        Test.setMock(WebServiceMock.class, new Mock());
        insert new Account(Name = 'a');
        System.assert(false, 'R: ' + callout('Tst_CalloutWebServicePending'));
    }

    @IsTest
    static void afterInsertInsideStartTest() {
        Test.setMock(WebServiceMock.class, new Mock());
        Test.startTest();
        insert new Account(Name = 'a');
        System.assert(false, 'R: ' + callout('Tst_CalloutWebServicePending'));
    }

    @IsTest
    static void afterSavepoint() {
        Test.setMock(WebServiceMock.class, new Mock());
        Savepoint sp = Database.setSavepoint();
        System.assert(false, 'R: ' + callout('Tst_CalloutWebServicePending'));
    }

    @IsTest
    static void afterSavepointAndInsert() {
        Test.setMock(WebServiceMock.class, new Mock());
        Savepoint sp = Database.setSavepoint();
        insert new Account(Name = 'a');
        System.assert(false, 'R: ' + callout('Tst_CalloutWebServicePending'));
    }
}
