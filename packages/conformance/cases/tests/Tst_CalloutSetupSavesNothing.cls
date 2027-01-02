@IsTest
private class Tst_CalloutSetupSavesNothing {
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
        List<Account> found = [SELECT Id FROM Account];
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

    @IsTest
    static void afterStopTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        Test.stopTest();
        System.assert(false, 'R: ' + [SELECT COUNT() FROM Account] + ' ' + callout());
    }
}
