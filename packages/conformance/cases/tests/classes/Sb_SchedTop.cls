public class Sb_SchedTop implements Schedulable {
    public static Integer runs = 0;
    public static String prefix;

    public void execute(SchedulableContext ctx) {
        runs++;
        prefix =ctx == null ? 'none' : String.valueOf(ctx.getTriggerId()).left(3);
        insert new Account(Name = 'Sb scheduled');
    }
}
