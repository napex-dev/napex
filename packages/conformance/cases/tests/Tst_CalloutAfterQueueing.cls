// A callout after the test method queued or scheduled a job, and after it aborted one.
@IsTest
private class Tst_CalloutAfterQueueing {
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

    @future
    static void later() {
    }

    static String callout() {
        try {
            new Http().send(new HttpRequest());
            return 'sent';
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    @IsTest
    static void queued() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.enqueueJob(new Idle());
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void queuedAndAborted() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.abortJob(System.enqueueJob(new Idle()));
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void batchAborted() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.abortJob(Database.executeBatch(new Sb_CalloutSetupIdleBatch()));
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void scheduled() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.schedule('Sb callout sched', '0 0 2 * * ?', new Sb_CalloutSetupSavingSchedule());
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void scheduledAndAborted() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.abortJob(System.schedule('Sb callout abort', '0 0 2 * * ?', new Sb_CalloutSetupSavingSchedule()));
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void abortedInsideStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        System.abortJob(System.enqueueJob(new Idle()));
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void future() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        later();
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void batch() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Database.executeBatch(new Sb_CalloutSetupIdleBatch());
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void scheduledBatch() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.scheduleBatch(new Sb_CalloutSetupIdleBatch(), 'Sb callout batch', 5);
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void queuedThenStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.enqueueJob(new Idle());
        Test.startTest();
        System.assert(false, 'R: ' + callout());
    }
}
