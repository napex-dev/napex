@IsTest
private class Tst_AsyncIsolation {
    static List<String> log = new List<String>();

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

    class Plain implements Queueable {
        public void execute(QueueableContext ctx) { log.add('ran'); }
    }

    class Calls implements Queueable, Database.AllowsCallouts {
        public void execute(QueueableContext ctx) { log.add('job callout ' + callout()); }
    }

    class Dml implements Queueable {
        public void execute(QueueableContext ctx) { insert new Account(Name = 'in job'); log.add('job dml'); }
    }

    static String jobs() {
        List<AsyncApexJob> js = [SELECT Status, JobType FROM AsyncApexJob];
        List<String> out = new List<String>();
        for (AsyncApexJob j : js) out.add(j.JobType + ' ' + j.Status);
        return String.join(out, ',');
    }

    @IsTest
    static void rollbackAroundEnqueue() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        System.enqueueJob(new Plain());
        Database.rollback(sp);
        Test.stopTest();
        System.assert(false, 'R: log=' + String.join(log, '|') + ' jobs=' + jobs());
    }

    @IsTest
    static void rollbackAroundEnqueueOutsideStartTest() {
        Savepoint sp = Database.setSavepoint();
        System.enqueueJob(new Plain());
        Database.rollback(sp);
        Test.startTest();
        Test.stopTest();
        System.assert(false, 'R: log=' + String.join(log, '|') + ' jobs=' + jobs());
    }

    @IsTest
    static void dmlInTestThenJobCallout() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        insert new Account(Name = 'before');
        Test.startTest();
        System.enqueueJob(new Calls());
        Test.stopTest();
        System.assert(false, 'R: ' + String.join(log, '|'));
    }

    @IsTest
    static void dmlBeforeStartTestThenJobCallout() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        insert new Account(Name = 'before');
        System.enqueueJob(new Calls());
        Test.startTest();
        Test.stopTest();
        System.assert(false, 'R: ' + String.join(log, '|'));
    }

    @IsTest
    static void savepointInTestThenJobCallout() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        System.enqueueJob(new Calls());
        Test.stopTest();
        System.assert(false, 'R: ' + String.join(log, '|'));
    }

    @IsTest
    static void jobDmlThenTestCallout() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        System.enqueueJob(new Dml());
        Test.stopTest();
        System.assert(false, 'R: ' + String.join(log, '|') + ' ' + callout());
    }
}
