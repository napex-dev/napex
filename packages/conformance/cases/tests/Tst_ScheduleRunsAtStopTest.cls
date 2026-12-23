@IsTest
private class Tst_ScheduleRunsAtStopTest {
    static Integer runs = 0;

    class Job implements Schedulable {
        public void execute(SchedulableContext ctx) {
            runs++;
            insert new Account(Name = 'scheduled');
        }
    }

    class Que implements Queueable {
        public void execute(QueueableContext ctx) {
            runs += 100;
        }
    }

    @IsTest
    static void queueableRunsAtStopTest() {
        Test.startTest();
        System.enqueueJob(new Que());
        Test.stopTest();
        System.assertEquals(100, runs, 'a queueable runs at stopTest');
    }

    @IsTest
    static void scheduledRunsAtStopTest() {
        Test.startTest();
        System.schedule('Tst stop one', '0 0 1 * * ?', new Job());
        Test.stopTest();
        System.assertEquals(1, runs, 'a scheduled job runs at stopTest');
    }

    @IsTest
    static void scheduledRunsWithoutStartTest() {
        System.schedule('Tst stop two', '0 0 1 * * ?', new Job());
        Test.stopTest();
        System.assertEquals(1, runs, 'stopTest alone');
    }

    @IsTest
    static void scheduledThenCronRow() {
        Test.startTest();
        Id id = System.schedule('Tst stop three', '0 0 2 * * ?', new Job());
        Test.stopTest();
        CronTrigger ct = [SELECT State, TimesTriggered FROM CronTrigger WHERE Id = :id];
        System.assertEquals('WAITING|0', ct.State + '|' + ct.TimesTriggered, 'the row after stopTest');
    }

    @IsTest
    static void executeCalledDirectly() {
        new Job().execute(null);
        System.assertEquals(1, runs, 'direct call');
    }
}
