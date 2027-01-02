// Run by the Dml_Batch* triggers: one debug line per trigger run with its size, its first and last row, how many rows of the object are stored by then, and the limits used. A case turns it on, and names the rows that fail.
public class Dml_Batch {
    public class BatchException extends Exception {}

    public static Boolean enabled = false;
    public static Boolean limitsToo = false;
    public static Integer runs = 0;
    public static Set<String> failBefore = new Set<String>();
    public static Set<String> failAfter = new Set<String>();
    public static Set<String> throwBefore = new Set<String>();
    public static Set<String> throwAfter = new Set<String>();
    public static Map<String, String> touches = new Map<String, String>();
    public static Map<String, Integer> makes = new Map<String, Integer>();

    static String name(SObject r, String field) {
        return String.valueOf(r.get(field));
    }

    public static void run(String field) {
        if (!enabled) return;
        runs++;
        List<SObject> rows = Trigger.isDelete ? Trigger.old : Trigger.new;
        String kind = String.valueOf(rows[0].getSObjectType());
        Integer queries = Limits.getQueries();
        String line = runs + ' ' + kind + ' ' + Trigger.operationType + ' ' + rows.size() + ' ' + name(rows[0], field) + '..' + name(rows[rows.size() - 1], field);
        line += ' stored ' + Database.countQuery('SELECT COUNT() FROM ' + kind);
        if (limitsToo) line += ' dml ' + Limits.getDmlStatements() + ' rows ' + Limits.getDmlRows() + ' queries ' + queries;
        System.debug(line);
        for (SObject r : rows) {
            String n = name(r, field);
            if (Trigger.isBefore ? failBefore.contains(n) : failAfter.contains(n)) r.addError('refused ' + n);
            if (Trigger.isBefore ? throwBefore.contains(n) : throwAfter.contains(n)) throw new BatchException('thrown ' + n);
        }
    }

    static String text(String message, Integer length) {
        return message.replaceAll('\\b[a-zA-Z0-9]{18}\\b', '<Id>').replace('\n', ' ').left(length);
    }

    public static void failures(String title, List<Database.SaveResult> results) {
        List<String> out = new List<String>();
        for (Integer i = 0; i < results.size(); i++) if (!results[i].isSuccess()) out.add(i + ' ' + results[i].getErrors()[0].getStatusCode() + ' ' + text(results[i].getErrors()[0].getMessage(), 120));
        System.debug(title + ' failed ' + out.size() + ': ' + (out.size() > 4 ? out[0] + ' | ' + out[out.size() - 1] : String.join(out, ' | ')));
    }

    public static void caught(String title, Exception e) {
        String out = title + ' ' + e.getTypeName() + ' ' + text(e.getMessage(), 200);
        if (e instanceof DmlException) {
            out += ' | rows ' + e.getNumDml();
            for (Integer i = 0; i < Math.min(e.getNumDml(), 3); i++) out += ' ' + e.getDmlIndex(i);
        }
        System.debug(out);
    }

    public static String code(String prefix, Integer i) {
        return prefix + String.valueOf(i).leftPad(3, '0');
    }

    public static List<Sb_Keyed__c> keyed(String prefix, Integer count) {
        List<Sb_Keyed__c> rows = new List<Sb_Keyed__c>();
        for (Integer i = 0; i < count; i++) rows.add(new Sb_Keyed__c(Code__c = code(prefix, i), Ext__c = code(prefix, i)));
        return rows;
    }

    public static void quietly(String verb, List<SObject> rows) {
        Boolean was = enabled;
        enabled = false;
        if (verb == 'insert') insert rows;
        if (verb == 'delete') delete rows;
        enabled = was;
    }

    public static void reset() {
        enabled = true;
        runs = 0;
        failBefore.clear();
        failAfter.clear();
        throwBefore.clear();
        throwAfter.clear();
    }
}
