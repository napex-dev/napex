public class Sb_UndoSched implements Schedulable {
    public static Id toAbort;
    String tag;

    public Sb_UndoSched(String tag) {
        this.tag = tag;
    }

    public void execute(SchedulableContext c) {
        insert new Account(Name = 'Sbja ran ' + tag);
    }
}
