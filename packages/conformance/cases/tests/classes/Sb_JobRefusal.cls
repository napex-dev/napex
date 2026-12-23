public class Sb_JobRefusal implements Queueable {
    public static List<String> ran = new List<String>();
    String tag;

    public Sb_JobRefusal(String tag) {
        this.tag = tag;
    }

    public void execute(QueueableContext c) {
        ran.add(tag);
    }

    @future
    public static void later(String tag) {
        ran.add(tag);
    }
}
