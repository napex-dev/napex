@IsTest
private class Tst_B3_AsyncJobRows {
    class Sched implements Schedulable {
        public void execute(SchedulableContext ctx) {}
    }

    @IsTest
    static void batchRow() {
        insert new List<Account>{ new Account(Name = 'a'), new Account(Name = 'b') };
        Test.startTest();
        Id jobId = Database.executeBatch(new Tst_B3_Batch(), 2);
        AsyncApexJob before = [SELECT Status, JobType, JobItemsProcessed, TotalJobItems FROM AsyncApexJob WHERE Id = :jobId];
        String b = before.Status + ' ' + before.JobType + ' ' + before.JobItemsProcessed + '/' + before.TotalJobItems;
        Test.stopTest();
        AsyncApexJob after = [SELECT Status, JobType, JobItemsProcessed, TotalJobItems, NumberOfErrors, CompletedDate FROM AsyncApexJob WHERE Id = :jobId];
        String a = after.Status + ' ' + after.JobType + ' ' + after.JobItemsProcessed + '/' + after.TotalJobItems + ' errors ' + after.NumberOfErrors + ' completed ' + (after.CompletedDate != null);
        System.assertEquals('before [Queued BatchApex 0/0] inFinish [Completed BatchApex 1/1 errors 0 Tst_B3_Batch] after [Completed BatchApex 1/1 errors 0 completed true] total rows 1', 'before [' + b + '] inFinish [' + Tst_B3_Batch.inFinish + '] after [' + a + '] total rows ' + [SELECT COUNT() FROM AsyncApexJob WHERE JobType = 'BatchApex']);
    }

    @IsTest
    static void scheduleRow() {
        Test.startTest();
        Id jobId = System.schedule('Tst B3 nightly', '0 30 2 * * ?', new Sched());
        Test.stopTest();
        CronTrigger ct = [SELECT CronExpression, State, TimesTriggered, NextFireTime, CronJobDetail.Name, CronJobDetail.JobType FROM CronTrigger WHERE Id = :jobId];
        Boolean future = ct.NextFireTime > Datetime.now();
        System.assertEquals('0 30 2 * * ? WAITING 0 Tst B3 nightly 7 next 10:30:00 future true byName 1', ct.CronExpression + ' ' + ct.State + ' ' + ct.TimesTriggered + ' ' + ct.CronJobDetail.Name + ' ' + ct.CronJobDetail.JobType + ' next ' + ct.NextFireTime.formatGmt('HH:mm:ss') + ' future ' + future
            + ' byName ' + [SELECT COUNT() FROM CronTrigger WHERE CronJobDetail.Name = 'Tst B3 nightly']);
    }
}
