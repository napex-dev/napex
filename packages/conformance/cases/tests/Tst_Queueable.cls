@IsTest
private class Tst_Queueable {
    static Integer runs = 0;

    class Make implements Queueable {
        String name;
        List<String> names = new List<String>();
        Make(String name) { this.name = name; }
        public void execute(QueueableContext ctx) {
            runs++;
            String suffix = names.isEmpty() ? '' : ' ' + String.join(names, ',');
            insert new Account(Name = name + suffix);
        }
    }

    class Flags implements Queueable {
        public void execute(QueueableContext ctx) {
            insert new Account(Name = 'isFuture ' + System.isFuture() + ' isQueueable ' + System.isQueueable() + ' isBatch ' + System.isBatch() + ' job ' + (ctx.getJobId() != null));
        }
    }

    class Chain implements Queueable {
        public void execute(QueueableContext ctx) {
            insert new Account(Name = 'first');
            System.enqueueJob(new Make('second'));
        }
    }

    class Boom implements Queueable {
        public void execute(QueueableContext ctx) {
            Integer x = 1 / 0;
        }
    }

    static Integer count(String name) {
        return [SELECT COUNT() FROM Account WHERE Name = :name];
    }

    @IsTest
    static void runsAtStopTest() {
        Test.startTest();
        Id jobId = System.enqueueJob(new Make('a'));
        System.assertNotEquals(null, jobId);
        System.assertEquals('707', String.valueOf(jobId).left(3));
        System.assertEquals(0, count('a'), 'not yet');
        Test.stopTest();
        System.assertEquals(1, count('a'), 'after stopTest');
    }

    @IsTest
    static void stateAtEnqueue() {
        Make job = new Make('b');
        job.names.add('x');
        Test.startTest();
        System.enqueueJob(job);
        job.name = 'changed';
        job.names.add('y');
        Test.stopTest();
        System.assertEquals(1, count('b x'), 'the job as it was when enqueued');
    }

    @IsTest
    static void staticsAfterStopTest() {
        Test.startTest();
        System.enqueueJob(new Make('c'));
        Test.stopTest();
        System.assertEquals(1, runs, 'static counted in the job');
    }

    @IsTest
    static void contextFlags() {
        Test.startTest();
        System.enqueueJob(new Flags());
        Test.stopTest();
        System.assertEquals(1, count('isFuture false isQueueable true isBatch false job true'));
    }

    @IsTest
    static void chained() {
        Test.startTest();
        System.enqueueJob(new Chain());
        Test.stopTest();
        System.assertEquals(1, count('first'));
        System.assertEquals(0, count('second'), 'chained job does not run in the test');
    }

    @IsTest
    static void throwsAtStopTest() {
        Test.startTest();
        System.enqueueJob(new Boom());
        Test.stopTest();
    }

    @IsTest
    static void notRunWithoutStopTest() {
        System.enqueueJob(new Make('d'));
        System.assertEquals(0, count('d'));
    }

    @IsTest
    static void throwsWithoutStopTest() {
        System.enqueueJob(new Boom());
    }

    @IsTest
    static void enqueueNull() {
        System.enqueueJob(null);
    }

    @IsTest
    static void limitCounts() {
        Test.startTest();
        System.enqueueJob(new Make('e'));
        System.enqueueJob(new Make('f'));
        System.assertEquals(2, Limits.getQueueableJobs());
        Test.stopTest();
        System.assertEquals(2, Limits.getQueueableJobs(), 'after stopTest');
    }
}
