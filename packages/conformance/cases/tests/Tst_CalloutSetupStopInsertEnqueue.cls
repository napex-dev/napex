// A callout after a @TestSetup that saves and queues an idle job after Test.stopTest.
@IsTest
private class Tst_CalloutSetupStopInsertEnqueue {
    class Ok implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) {
            HttpResponse res = new HttpResponse();
            res.setStatusCode(200);
            return res;
        }
    }

    class Idle implements Queueable {
        public void execute(QueueableContext context) {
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
        Test.startTest();
        Test.stopTest();
        insert new Account(Name = 'a');
        System.enqueueJob(new Idle());
    }

    @IsTest
    static void beforeStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.assert(false, 'R: ' + [SELECT COUNT() FROM Account] + ' ' + callout());
    }
}
