public class Sb_SavepointHolder {
    public static Savepoint sp;
    public static List<String> log = new List<String>();

    public static void visit(String name) {
        if (sp == null) {
            sp = Database.setSavepoint();
            log.add('set in ' + name);
            return;
        }
        insert new Account(Name = 'Sbjx in the retry');
        try {
            Database.rollback(sp);
            log.add('rolled back in ' + name);
        } catch (Exception e) {
            log.add(e.getTypeName() + ' ' + e.getMessage());
        }
    }
}
