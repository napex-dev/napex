// A callout after a @TestSetup that aborts the saving job it queued and then queues an idle one.
@IsTest
private class Tst_CalloutSetupAbortThenIdle {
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
        System.abortJob(System.enqueueJob(new Saves()));
        System.enqueueJob(new Idle());
    }

    @IsTest
    static void beforeStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.assert(false, 'R: ' + [SELECT COUNT() FROM Account] + ' ' + callout());
    }
}
