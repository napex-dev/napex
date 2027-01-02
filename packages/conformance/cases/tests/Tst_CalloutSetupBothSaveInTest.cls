@IsTest
private class Tst_CalloutSetupBothSaveInTest {
    class Ok implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) {
            HttpResponse res = new HttpResponse();
            res.setStatusCode(200);
            return res;
        }
    }

    class Saves implements Queueable {
        public void execute(QueueableContext context) {
            insert new Account(Name = 'q');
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
        insert new Account(Name = 'a');
        Test.startTest();
        System.enqueueJob(new Saves());
        Test.stopTest();
    }

    @IsTest
    static void beforeStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.assert(false, 'R: ' + [SELECT COUNT() FROM Account] + ' ' + callout());
    }
}
