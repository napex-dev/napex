public class Sb_SigJob implements Queueable {
    public static List<String> ran = new List<String>();
    String tag;

    public Sb_SigJob(String tag) {
        this.tag = tag;
    }

    public void execute(QueueableContext c) {
        ran.add(tag);
    }

    public static String enqueue(String signature, String tag) {
        AsyncOptions options = new AsyncOptions();
        options.DuplicateSignature = new System.QueueableDuplicateSignature.Builder().addString(signature).build();
        try {
            System.enqueueJob(new Sb_SigJob(tag), options);
            return 'accepted';
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }
}
