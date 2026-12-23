public class Dml_NestLog {
    public static List<String> log = new List<String>();
    public static Integer depth = 0;
    public static List<Sb_Child__c> held;

    public static Map<Id, String> names = new Map<Id, String>();

    public static String named(Id record) {
        return record == null ? 'null' : names.get(record);
    }

    public static void remove(String label, SObject row) {
        try {
            Database.DeleteResult r = Database.delete(row, false);
            log.add(label + ' deleted ' + r.isSuccess() + (r.isSuccess() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage()));
        } catch (Exception e) {
            log.add(label + ' ' + e.getTypeName() + ': ' + e.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>'));
        }
    }

    public static void change(String label, SObject row) {
        try {
            update row;
            log.add(label + ' updated');
        } catch (Exception e) {
            log.add(label + ' ' + e.getTypeName() + ': ' + e.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>'));
        }
    }
}
