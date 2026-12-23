public class Sb_DynamicEnforcedOld {
    public static String count(String name) {
        try {
            return String.valueOf(Database.query('SELECT Id, Name FROM Account WHERE Name = \'' + name + '\' WITH SECURITY_ENFORCED').size());
        } catch (Exception e) {
            return e.getTypeName() + ': ' + e.getMessage();
        }
    }
}
