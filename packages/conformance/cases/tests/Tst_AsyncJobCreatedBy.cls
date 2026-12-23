@IsTest
private class Tst_AsyncJobCreatedBy {
    class Job implements Queueable {
        public void execute(QueueableContext ctx) {}
    }

    static String describe(AsyncApexJob j) {
        return (j.CreatedById == UserInfo.getUserId()) + ' ' + (j.CreatedBy.Name == UserInfo.getName()) + ' ' + (j.CreatedBy.Id == UserInfo.getUserId()) + ' ' + (j.CreatedDate != null);
    }

    @IsTest
    static void batchJob() {
        Test.startTest();
        Id jobId = Database.executeBatch(new Tst_B3_Batch(), 2);
        Test.stopTest();
        AsyncApexJob j = [SELECT CreatedById, CreatedBy.Id, CreatedBy.Name, CreatedDate FROM AsyncApexJob WHERE Id = :jobId];
        System.assertEquals('true true true true', describe(j));
    }

    @IsTest
    static void queueableJob() {
        Test.startTest();
        Id jobId = System.enqueueJob(new Job());
        Test.stopTest();
        AsyncApexJob j = [SELECT CreatedById, CreatedBy.Id, CreatedBy.Name, CreatedDate FROM AsyncApexJob WHERE Id = :jobId];
        System.assertEquals('true true true true', describe(j));
    }
}
