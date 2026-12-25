public class Sb_ConvertJob implements Queueable {
    public static List<String> ran = new List<String>();
    public static List<String> fired = new List<String>();
    String tag;

    public Sb_ConvertJob(String tag) {
        this.tag = tag;
    }

    public void execute(QueueableContext c) {
        ran.add(tag);
    }

    @future
    public static void later(String tag) {
        ran.add(tag);
    }

    public static void queue(String tag) {
        System.enqueueJob(new Sb_ConvertJob('queueable ' + tag));
        later('future ' + tag);
    }
}
