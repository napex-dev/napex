@IsTest
private class Tst_CalloutSetupFinalizerSaves {
    class Ok implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) {
            HttpResponse res = new HttpResponse();
            res.setStatusCode(200);
            return res;
        }
    }

    class Save implements System.Finalizer {
        public void execute(System.FinalizerContext context) {
            insert new Account(Name = 'z');
        }
    }

    class Work implements Queueable {
        public void execute(QueueableContext context) {
            System.attachFinalizer(new Save());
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
