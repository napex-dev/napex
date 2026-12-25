// What the guard triggers of dml/909 and dml/911 do: `refuse` names the step (`add` or `throw`) and the trigger event.
public class Dml_Guard {
    public class RefusedException extends Exception {}
    public static String refuse;
    public static String only;
    public static String retitle;
    public static void run(List<SObject> rows) {
        String event = (Trigger.isBefore ? 'before ' : 'after ') + (Trigger.isDelete ? 'delete' : 'update');
        System.debug('trigger ' + event + ' ' + rows.size());
        if (!refuse.endsWith(event)) return;
        if (refuse.startsWith('throw')) throw new RefusedException('Sbg ' + event);
        for (SObject row : rows) {
            if (only == null || only == (String) row.get('Id')) row.addError('Sbg ' + event);
        }
    }
}
