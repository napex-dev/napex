@IsTest
private class Tst_CalloutSetupFinalizerIdle {
    class Ok implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) {
            HttpResponse res = new HttpResponse();
            res.setStatusCode(200);
            return res;
        }
    }

    class Idle implements System.Finalizer {
        public void execute(System.FinalizerContext context) {
        }
    }

    class Work implements Queueable {
        public void execute(QueueableContext context) {
            insert new Account(Name = 'q');
            System.attachFinalizer(new Idle());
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
        System.enqueueJob(new Work());
    }

    @IsTest
    static void beforeStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.assert(false, 'R: ' + [SELECT COUNT() FROM Account] + ' ' + callout());
    }
}
