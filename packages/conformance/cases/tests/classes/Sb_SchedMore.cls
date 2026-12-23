public class Sb_SchedMore implements Schedulable {
    public static List<String> log = new List<String>();
    String mode;

    public Sb_SchedMore(String mode) {
        this.mode = mode;
    }

    public void execute(SchedulableContext ctx) {
        log.add(mode + ' scheduled=' + System.isScheduled() + ' future=' + System.isFuture() + ' queueable=' + System.isQueueable() + ' batch=' + System.isBatch()
            + ' queries=' + Limits.getLimitQueries() + ' dml=' + Limits.getDmlStatements());
        mode = 'changed by the job';
        if (log.size() > 3) return;
        if (log[0].startsWith('throws')) throw new IllegalArgumentException('from the scheduled job');
        if (log[0].startsWith('enqueues')) System.enqueueJob(new Child());
        if (log[0].startsWith('futures')) later();
        if (log[0].startsWith('again')) System.schedule('Sb again ' + log.size(), '0 0 0 * * ?', new Sb_SchedMore('again ' + log.size()));
        if (log[0].startsWith('callout')) log.add(Sb_JobCallout.callout());
    }

    @future
    static void later() {
        log.add('future ran');
    }

    public class Child implements Queueable {
        public void execute(QueueableContext ctx) {
            log.add('queueable ran scheduled=' + System.isScheduled());
        }
    }
}
