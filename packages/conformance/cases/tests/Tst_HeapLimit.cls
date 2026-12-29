// The heap in a test: what is held may pass the limit until 50 MiB have been allocated, then the org measures and throws; Test.startTest and a job go on from what is held.
@IsTest
private class Tst_HeapLimit {
    static List<String> held = new List<String>();
    static String seen;

    static void hold(Integer megabytes) {
        String tenth = 'abcdefghij'.repeat(10000);
        for (Integer i = 0; i < megabytes * 10; i++) held.add(tenth + i);
    }

    static Integer megabytes() {
        return Math.round(Limits.getHeapSize() / 1000000.0);
    }

    public class Job implements Queueable {
        Integer more;
        public Job(Integer more) {
            this.more = more;
        }
        public void execute(QueueableContext qc) {
            seen = 'at first ' + megabytes();
            hold(more);
            seen += ', then ' + megabytes() + ' of ' + Limits.getLimitHeapSize();
        }
    }

    @IsTest
    static void heldPastTheLimit() {
        hold(24);
        System.assertEquals(24, megabytes());
    }

    @IsTest
    static void allocatedPastTheCheck() {
        insert new Account(Name = 'before');
        try {
            hold(60);
        } catch (Exception e) {
            System.assert(false, 'caught');
        } finally {
            held.clear();
        }
    }

    @IsTest
    static void letGo() {
        String tenth = 'abcdefghij'.repeat(10000);
        for (Integer i = 0; i < 1200; i++) {
            String gone = tenth + i;
        }
        System.assertEquals(0, megabytes());
    }

    @IsTest
    static void startTestKeepsWhatIsHeld() {
        hold(5);
        System.assertEquals(5, megabytes(), 'before');
        Test.startTest();
        System.assertEquals(5, megabytes(), 'after startTest');
        hold(2);
        System.assertEquals(7, megabytes(), 'between');
        Test.stopTest();
        System.assertEquals(7, megabytes(), 'after stopTest');
    }

    @IsTest
    static void startTestCountsOn() {
        hold(40);
        Test.startTest();
        hold(20);
        Test.stopTest();
        System.assertEquals(60, megabytes());
    }

    @IsTest
    static void aJob() {
        hold(5);
        Test.startTest();
        System.enqueueJob(new Job(3));
        Test.stopTest();
        System.assertEquals('at first 5, then 8 of 25000000', seen);
        System.assertEquals(8, megabytes(), 'after the job');
    }

    @IsTest
    static void aJobPastTheSynchronousLimit() {
        Test.startTest();
        System.enqueueJob(new Job(60));
        Test.stopTest();
        System.assertEquals('at first 0, then 60 of 25000000', seen);
    }

    static void holdThrough(Integer megabytes) {
        hold(megabytes);
    }

    @IsTest
    static void twoCallsDeep() {
        holdThrough(60);
    }

    @IsTest
    static void inTheTestItself() {
        String tenth = 'abcdefghij'.repeat(10000);
        for (Integer i = 0; i < 600; i++) {
            held.add(tenth + i);
        }
    }

    @IsTest
    static void byCallsOfThePlatform() {
        for (Integer i = 0; i < 600; i++) {
            held.add('abcdefghij'.repeat(10000));
        }
    }

    @IsTest
    static void setToNull() {
        List<String> own = new List<String>();
        String tenth = 'abcdefghij'.repeat(10000);
        for (Integer i = 0; i < 90; i++) {
            own.add(tenth + i);
        }
        own = null;
        System.assertEquals(0, megabytes());
    }

    static void letGo(Integer megabytes) {
        String tenth = 'abcdefghij'.repeat(10000);
        for (Integer i = 0; i < megabytes * 10; i++) {
            String gone = tenth + i;
        }
    }

    @IsTest
    static void aJobAfterAllocationsOfTheTest() {
        letGo(20);
        Test.startTest();
        System.enqueueJob(new Job(35));
        Test.stopTest();
        System.assertEquals('at first 0, then 35 of 25000000', seen);
    }

    @IsTest
    static void allocationsAfterThoseOfAJob() {
        Test.startTest();
        System.enqueueJob(new Job(35));
        Test.stopTest();
        hold(20);
        System.assertEquals(55, megabytes());
    }
}
