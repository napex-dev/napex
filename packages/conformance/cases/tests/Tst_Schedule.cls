@IsTest
private class Tst_Schedule {
    class Job implements Schedulable {
        public void execute(SchedulableContext ctx) {
            insert new Account(Name = 'scheduled');
        }
    }

    @IsTest
    static void notRunAtStopTest() {
        Test.startTest();
        Id jobId = System.schedule('Tst job', '0 0 1 * * ?', new Job());
        System.assertEquals('08e', String.valueOf(jobId).left(3));
        Test.stopTest();
        System.assertEquals(0, [SELECT COUNT() FROM Account], 'a scheduled job does not run at stopTest');
    }

    @IsTest
    static void badCron() {
        System.schedule('Tst bad', 'not a cron', new Job());
    }

    @IsTest
    static void sameNameTwice() {
        System.schedule('Tst twice', '0 0 1 * * ?', new Job());
        System.schedule('Tst twice', '0 0 2 * * ?', new Job());
    }
}
