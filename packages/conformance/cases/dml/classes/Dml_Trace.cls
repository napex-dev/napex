// Switch for the activity triggers of dml/101: they print what they see only while `enabled` is set.
public class Dml_Trace {
    public static Boolean enabled = false;
    public static String fmt(Datetime d) { return d == null ? 'null' : d.formatGmt('yyyy-MM-dd HH:mm'); }
    public static String task(Task t, String phase) {
        return phase + ' Task ' + t.Subject + ' status=' + t.Status + ' priority=' + t.Priority + ' isClosed=' + t.IsClosed + ' accountId=' + (t.AccountId == null ? 'null' : 'set');
    }
    public static String event(Event e, String phase) {
        return phase + ' Event ' + e.Subject + ' end=' + fmt(e.EndDateTime) + ' dur=' + e.DurationInMinutes + ' activityDate=' + e.ActivityDate + ' activityDateTime=' + fmt(e.ActivityDateTime) + ' accountId=' + (e.AccountId == null ? 'null' : 'set');
    }
}
