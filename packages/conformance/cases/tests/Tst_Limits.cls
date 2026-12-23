@IsTest
private class Tst_Limits {
    static Integer asyncQueries;
    static Integer asyncDmlRows;
    static Integer asyncUsed;
    static Integer asyncDmlStatements;
    static Integer asyncQueryRows;

    public class Job implements Queueable {
        public void execute(QueueableContext qc) {
            asyncUsed = Limits.getQueries() + Limits.getDmlStatements();
            asyncQueries = Limits.getLimitQueries();
            asyncDmlStatements = Limits.getLimitDmlStatements();
            asyncQueryRows = Limits.getLimitQueryRows();
            asyncDmlRows = Limits.getLimitDmlRows();
            System.debug('async limits queries=' + Limits.getLimitQueries() + ' dmlStatements=' + Limits.getLimitDmlStatements() + ' dmlRows=' + Limits.getLimitDmlRows() + ' queryRows=' + Limits.getLimitQueryRows());
        }
    }

    @IsTest
    static void limitsInATest() {
        System.assertEquals(150, Limits.getLimitDmlStatements());
        System.assertEquals(10000, Limits.getLimitDmlRows());
        System.assertEquals(100, Limits.getLimitQueries());
        System.assertEquals(50000, Limits.getLimitQueryRows());
        System.assertEquals(0, Limits.getDmlStatements());
        System.assertEquals(0, Limits.getQueries());
    }

    @IsTest
    static void startAndStopTest() {
        insert new Account(Name = 'before');
        List<Account> xs = [SELECT Id FROM Account];
        System.assertEquals(1, Limits.getDmlStatements());
        System.assertEquals(1, Limits.getDmlRows());
        System.assertEquals(1, Limits.getQueries());
        System.assertEquals(1, Limits.getQueryRows());
        Test.startTest();
        System.assertEquals(0, Limits.getDmlStatements(), 'fresh DML statements');
        System.assertEquals(0, Limits.getDmlRows(), 'fresh DML rows');
        System.assertEquals(0, Limits.getQueries(), 'fresh queries');
        System.assertEquals(0, Limits.getQueryRows(), 'fresh query rows');
        insert new List<Account>{ new Account(Name = 'a'), new Account(Name = 'b') };
        xs = [SELECT Id FROM Account];
        System.assertEquals(1, Limits.getDmlStatements());
        System.assertEquals(2, Limits.getDmlRows());
        System.assertEquals(1, Limits.getQueries());
        System.assertEquals(3, Limits.getQueryRows());
        Test.stopTest();
        System.assertEquals(1, Limits.getDmlStatements(), 'restored DML statements');
        System.assertEquals(1, Limits.getDmlRows(), 'restored DML rows');
        System.assertEquals(1, Limits.getQueries(), 'restored queries');
        System.assertEquals(1, Limits.getQueryRows(), 'restored query rows');
    }

    @IsTest
    static void asyncLimits() {
        Test.startTest();
        System.enqueueJob(new Job());
        Test.stopTest();
        System.assertEquals(200, asyncQueries);
        System.assertEquals(10000, asyncDmlRows);
        System.assertEquals(0, asyncUsed);
        System.assertEquals(150, asyncDmlStatements);
        System.assertEquals(50000, asyncQueryRows);
    }

    @IsTest
    static void asyncLimitsLogged() {
        Test.startTest();
        System.enqueueJob(new Job());
        Test.stopTest();
    }

    @IsTest
    static void dmlStatementsExceeded() {
        for (Integer i = 0; i < 151; i++) insert new Account(Name = 'n' + i);
    }

    @IsTest
    static void queriesExceeded() {
        for (Integer i = 0; i < 101; i++) { List<Account> xs = [SELECT Id FROM Account]; }
    }

    @IsTest
    static void dmlStatementsResetByStartTest() {
        for (Integer i = 0; i < 100; i++) insert new Account(Name = 'n' + i);
        Test.startTest();
        for (Integer i = 0; i < 150; i++) insert new Account(Name = 'm' + i);
        System.assertEquals(150, Limits.getDmlStatements());
        Test.stopTest();
        System.assertEquals(100, Limits.getDmlStatements());
    }

    @IsTest
    static void caughtLimitException() {
        try {
            for (Integer i = 0; i < 151; i++) insert new Account(Name = 'n' + i);
        } catch (Exception e) {
            System.assert(false, 'caught ' + e.getTypeName());
        }
    }
}
