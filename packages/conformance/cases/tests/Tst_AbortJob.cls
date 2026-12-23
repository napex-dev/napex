@IsTest
private class Tst_AbortJob {
    public class Job implements Schedulable {
        public void execute(SchedulableContext ctx) {}
    }

    public class Que implements Queueable {
        public void execute(QueueableContext ctx) {}
    }

    @IsTest
    static void abortScheduled() {
        Id id = System.schedule('Tst abort sched', '0 0 2 * * ?', new Job());
        System.abortJob(id);
        System.assertEquals('x', '' + [SELECT COUNT() FROM CronTrigger WHERE Id = :id]);
    }

    @IsTest
    static void abortQueueable() {
        Test.startTest();
        Id id = System.enqueueJob(new Que());
        System.abortJob(id);
        Test.stopTest();
        AsyncApexJob j = [SELECT Status, JobType FROM AsyncApexJob WHERE Id = :id];
        System.assertEquals('x', j.Status + ' ' + j.JobType);
    }

    @IsTest
    static void abortQueueableAfterStop() {
        Test.startTest();
        Id id = System.enqueueJob(new Que());
        Test.stopTest();
        System.abortJob(id);
        AsyncApexJob j = [SELECT Status FROM AsyncApexJob WHERE Id = :id];
        System.assertEquals('x', j.Status);
    }

    @IsTest
    static void abortNull() {
        System.abortJob(null);
    }

    @IsTest
    static void abortUnknownId() {
        System.abortJob('707000000000001AAA');
        System.assert(true, 'no error');
    }

    @IsTest
    static void abortOtherKindOfId() {
        System.abortJob(UserInfo.getUserId());
    }
}
