@IsTest
private class Tst_CalloutSetupSavepoint {
    class Ok implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) {
            HttpResponse res = new HttpResponse();
            res.setStatusCode(200);
            return res;
        }
    }

    static String callout() {
        try {
            new Http().send(new HttpRequest());
            return 'sent';
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    @TestSetup
    static void makeData() {
        Savepoint sp = Database.setSavepoint();
    }

    @IsTest
    static void beforeStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.assert(false, 'R: ' + [SELECT COUNT() FROM Account] + ' ' + callout());
    }

    @IsTest
    static void insideStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        System.assert(false, 'R: ' + [SELECT COUNT() FROM Account] + ' ' + callout());
        Test.stopTest();
    }
}
