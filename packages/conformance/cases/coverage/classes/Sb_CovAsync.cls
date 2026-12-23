// Coverage probe: future and queueable code (case coverage/Tst_CovAsync).
public class Sb_CovAsync implements Queueable {
    @future
    public static void later() {
        Integer a = 1;
    }

    public void execute(QueueableContext context) {
        Integer b = 2;
    }

    public static void start() {
        later();
        System.enqueueJob(new Sb_CovAsync());
    }
}
