public class Tst_NpspChainHandler {
    public static List<String> log = new List<String>();
    public static Integer runs = 0;
    public static Boolean job = false;

    public class Next implements Queueable {
        public void execute(QueueableContext ctx) { log.add('next ran'); }
    }

    public static void run(List<Sb_Nest__c> rows) {
        runs += 1;
        log.add('trigger run ' + runs + ' rows ' + rows.size() + ' queueable ' + System.isQueueable() + ' future ' + System.isFuture() + ' batch ' + System.isBatch() + ' limits ' + Limits.getQueueableJobs() + '/' + Limits.getLimitQueueableJobs());
        System.enqueueJob(job ? (Queueable) new Tst_NpspChainDepthJob() : new Next());
        log.add('enqueued');
    }
}
