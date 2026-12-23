System.debug(Limits.getLimitQueueableJobs());
System.debug(Limits.getQueueableJobs());
System.enqueueJob(new Q());
System.debug(Limits.getQueueableJobs());
System.debug(Limits.getLimitQueueableJobs());

public class Q implements Queueable {
    public void execute(QueueableContext ctx) {}
}
