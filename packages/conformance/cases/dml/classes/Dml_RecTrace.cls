// What the triggers of Sb_Rec__c saw, in order (cases dml/190-199); a case prints `log` at the end.
public class Dml_RecTrace {
    public static List<String> log = new List<String>();
    /** Both Sb_Rec__c's and Sb_Alert__c's events in the order they ran (case dml/331). */
    public static List<String> all = new List<String>();
    public static void see(String phase, List<Sb_Rec__c> rows) {
        List<String> seen = new List<String>();
        for (Sb_Rec__c r : rows) seen.add(r.Name + '/' + r.Mode__c + '/' + r.Note__c);
        log.add(phase + ' ' + String.join(seen, ','));
        all.add('Rec ' + phase + ' ' + String.join(seen, ','));
    }
}
