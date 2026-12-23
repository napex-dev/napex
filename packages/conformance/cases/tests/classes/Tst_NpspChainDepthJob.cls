public class Tst_NpspChainDepthJob implements Queueable {
    public static List<String> log = new List<String>();

    public void execute(QueueableContext ctx) {
        String depth;
        try {
            depth = String.valueOf(System.AsyncInfo.getCurrentQueueableStackDepth());
        } catch (Exception e) {
            depth = e.getTypeName();
        }
        log.add('depth ' + depth + ' has max ' + System.AsyncInfo.hasMaxStackDepth());
        try {
            System.enqueueJob(new Tst_NpspChainHandler.Next());
            log.add('direct ok');
        } catch (Exception e) {
            log.add('direct ' + e.getMessage());
        }
    }
}
