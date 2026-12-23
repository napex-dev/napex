// A Queueable that enqueues another from a test: what a job sees of the test's statics, its own limits, and a job enqueued before Test.startTest.
@IsTest
private class Tst_NpspQueueChain {
    static List<String> log = new List<String>();
    static Set<String> seen = new Set<String>();

    class Next implements Queueable {
        public void execute(QueueableContext ctx) { log.add('next ran'); }
    }

    class Chain implements Queueable {
        String tag;
        Chain(String tag) { this.tag = tag; }
        public void execute(QueueableContext ctx) {
            log.add(tag + ' sees ' + seen + ' limits ' + Limits.getQueueableJobs() + '/' + Limits.getLimitQueueableJobs());
            seen.add(tag);
            try {
                System.enqueueJob(new Next());
                log.add(tag + ' enqueued ' + Limits.getQueueableJobs());
            } catch (Exception e) {
                log.add(tag + ' ' + e.getTypeName() + ' ' + e.getMessage());
            }
        }
    }

    @IsTest
    static void enqueuedInsideStartTest() {
        seen.add('test');
        Test.startTest();
        System.enqueueJob(new Chain('a'));
        Test.stopTest();
        System.assert(false, 'R: ' + String.join(log, '|') + ' after ' + seen);
    }

    @IsTest
    static void enqueuedBeforeStartTest() {
        seen.add('test');
        System.enqueueJob(new Chain('b'));
        Test.startTest();
        Test.stopTest();
        System.assert(false, 'R: ' + String.join(log, '|') + ' after ' + seen);
    }

    @IsTest
    static void oneBeforeAndOneInside() {
        System.enqueueJob(new Chain('before'));
        Test.startTest();
        System.enqueueJob(new Chain('inside'));
        Test.stopTest();
        System.assert(false, 'R: ' + String.join(log, '|') + ' after ' + seen);
    }

    @IsTest
    static void noStartTest() {
        System.enqueueJob(new Chain('c'));
        System.assert(false, 'R: ' + String.join(log, '|') + ' end');
    }
}
