// What the trigger of Sb_Stop__c saw, in order, and the lines the Custom Error cases (dml/363, 364, 366, 368-371) show of a failed save.
public class Dml_StopTrace {
    public static List<String> log = new List<String>();

    /** The errors of a DmlException, a line each. */
    public static List<String> of(String name, DmlException e) {
        List<String> out = new List<String>{ name + ' ' + e.getTypeName() + ' ' + e.getMessage() };
        for (Integer i = 0; i < e.getNumDml(); i++) {
            out.add(name + ' #' + i + ' row ' + e.getDmlIndex(i) + ' ' + e.getDmlStatusCode(i) + ' [' + e.getDmlMessage(i) + '] fields ' + e.getDmlFieldNames(i) + ' id ' + (e.getDmlId(i) == null ? 'null' : 'set'));
        }
        return out;
    }

    /** One result of a partial save. */
    public static String of(String name, Boolean success, Id rowId, List<Database.Error> errors) {
        List<String> parts = new List<String>();
        for (Database.Error e : errors) parts.add(e.getStatusCode() + ' [' + e.getMessage() + '] fields ' + e.getFields());
        return name + ' success=' + success + ' id ' + (rowId == null ? 'null' : 'set') + ' ' + String.join(parts, ' | ');
    }

    /** What the trigger saw since the last call. */
    public static String trace(String name) {
        String seen = name + ' trace ' + String.join(log, '; ');
        log.clear();
        return seen;
    }
}
