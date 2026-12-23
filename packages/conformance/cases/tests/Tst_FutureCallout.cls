@IsTest
private class Tst_FutureCallout {
    static List<String> log = new List<String>();

    @future(callout=true)
    static void call() { log.add('future ' + Sb_JobCallout.callout()); }

    @future
    static void callUndeclared() { log.add('undeclared ' + Sb_JobCallout.callout()); }

    @future(callout=true)
    static void dmlThenCall() {
        insert new Account(Name = 'in future');
        log.add('dml then ' + Sb_JobCallout.callout());
    }

    class QueuePlain implements Queueable {
        public void execute(QueueableContext ctx) { log.add('queueable ' + Sb_JobCallout.callout()); }
    }

    static void mock() {
        Test.setMock(HttpCalloutMock.class, new Sb_JobCallout.Ok());
    }

    static void done() {
        System.assert(false, 'R: ' + String.join(log, '|') + String.join(Sb_JobCallout.log, '|'));
    }

    @IsTest
    static void dmlBeforeStartTest() {
        mock();
        insert new Account(Name = 'before');
        Test.startTest();
        call();
        Test.stopTest();
        done();
    }

    @IsTest
    static void dmlInStartTest() {
        mock();
        Test.startTest();
        insert new Account(Name = 'inside');
        call();
        Test.stopTest();
        done();
    }

    @IsTest
    static void dmlInStartTestNoStopTest() {
        mock();
        insert new Account(Name = 'outside');
        call();
        log.add('end of method');
    }

    @IsTest
    static void futureWithOwnDml() {
        mock();
        Test.startTest();
        dmlThenCall();
        Test.stopTest();
        done();
    }

    @IsTest
    static void futureWithoutCalloutTrue() {
        mock();
        Test.startTest();
        callUndeclared();
        Test.stopTest();
        done();
    }

    @IsTest
    static void savepointThenFuture() {
        mock();
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        call();
        Test.stopTest();
        done();
    }

    @IsTest
    static void testCalloutAfterStopTest() {
        mock();
        Test.startTest();
        insert new Account(Name = 'inside');
        call();
        Test.stopTest();
        log.add('after ' + Sb_JobCallout.callout());
        done();
    }

    @IsTest
    static void batchWithCallouts() {
        mock();
        insert new Account(Name = 'before');
        Test.startTest();
        Database.executeBatch(new Sb_BatchCalls());
        Test.stopTest();
        done();
    }

    @IsTest
    static void batchWithoutCallouts() {
        mock();
        insert new Account(Name = 'before');
        Test.startTest();
        Database.executeBatch(new Sb_BatchPlain());
        Test.stopTest();
        done();
    }

    @IsTest
    static void queueableWithoutCallouts() {
        mock();
        Test.startTest();
        System.enqueueJob(new QueuePlain());
        Test.stopTest();
        done();
    }
}
