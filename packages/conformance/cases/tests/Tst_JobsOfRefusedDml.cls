@IsTest
private class Tst_JobsOfRefusedDml {
    private static String after() {
        List<String> ran = Sb_JobRefusal.ran;
        ran.sort();
        return String.join(ran, ', ') + ' | enqueued ' + Limits.getQueueableJobs() + ' ' + Limits.getFutureCalls();
    }

    @IsTest
    static void refusedStatement() {
        Test.startTest();
        try {
            insert as system new Sb_Formula__c(Name = 'Sbjr bad');
        } catch (DmlException e) {
        }
        String counted = 'counted ' + Limits.getQueueableJobs() + ' ' + Limits.getFutureCalls();
        Test.stopTest();
        System.assertEquals('', counted + '; ' + after());
    }

    @IsTest
    static void refusedRowOfAPartialSave() {
        Test.startTest();
        Database.insert(new List<Sb_Formula__c>{ new Sb_Formula__c(Name = 'Sbjr bad') }, false, AccessLevel.SYSTEM_MODE);
        Test.stopTest();
        System.assertEquals('', after());
    }

    @IsTest
    static void rolledBackSavepoint() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        System.enqueueJob(new Sb_JobRefusal('queueable'));
        Sb_JobRefusal.later('future');
        Database.rollback(sp);
        String counted = 'counted ' + Limits.getQueueableJobs() + ' ' + Limits.getFutureCalls();
        Test.stopTest();
        System.assertEquals('', counted + '; ' + after());
    }
}
