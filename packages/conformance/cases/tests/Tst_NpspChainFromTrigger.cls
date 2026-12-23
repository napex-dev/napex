// A trigger that enqueues a Queueable, fired by the DML of a job a test runs: allOrNone, partial success and a future method.
@IsTest
private class Tst_NpspChainFromTrigger {
    class Writer implements Queueable {
        Integer count;
        Boolean allOrNone;
        Writer(Integer count, Boolean allOrNone) { this.count = count; this.allOrNone = allOrNone; }
        public void execute(QueueableContext ctx) { write(count, allOrNone); }
    }

    static void write(Integer count, Boolean allOrNone) {
        List<Sb_Nest__c> rows = new List<Sb_Nest__c>();
        for (Integer i = 0; i < count; i++) rows.add(new Sb_Nest__c(Name = 'Sb_Chain' + i));
        try {
            for (Database.SaveResult r : Database.insert(rows, allOrNone)) {
                Tst_NpspChainHandler.log.add('row ' + r.isSuccess() + (r.isSuccess() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage()));
            }
        } catch (Exception e) {
            Tst_NpspChainHandler.log.add(e.getTypeName() + ' ' + e.getMessage());
        }
    }

    static void report() {
        System.assert(false, 'R: ' + String.join(Tst_NpspChainHandler.log, '|') + ' rows ' + [SELECT COUNT() FROM Sb_Nest__c]);
    }

    @IsTest
    static void jobInsertsOne() {
        Test.startTest();
        System.enqueueJob(new Writer(1, true));
        Test.stopTest();
        report();
    }

    @IsTest
    static void jobInsertsPartialOne() {
        Test.startTest();
        System.enqueueJob(new Writer(1, false));
        Test.stopTest();
        report();
    }

    @IsTest
    static void jobInsertsPartialTwo() {
        Test.startTest();
        System.enqueueJob(new Writer(2, false));
        Test.stopTest();
        report();
    }

    @IsTest
    static void futureInsertsOne() {
        Test.startTest();
        later();
        Test.stopTest();
        report();
    }

    @future
    static void later() {
        write(1, true);
    }

    @IsTest
    static void testInsertsOne() {
        Test.startTest();
        write(1, true);
        Test.stopTest();
        report();
    }
}
