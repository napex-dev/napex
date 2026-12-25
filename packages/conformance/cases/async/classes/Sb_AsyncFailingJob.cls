public class Sb_AsyncFailingJob implements Queueable {
    @future
    public static void later() {
        insert new Account(Name = 'Sb_Async failing future');
        Integer zero = 1 / 0;
    }

    public void execute(QueueableContext context) {
        insert new Account(Name = 'Sb_Async failing');
        Integer zero = 1 / 0;
    }
}
