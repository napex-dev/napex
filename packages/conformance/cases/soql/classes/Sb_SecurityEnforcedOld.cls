public class Sb_SecurityEnforcedOld {
    public static Integer count(String name) {
        return [SELECT Id, Name FROM Account WHERE Name = :name WITH SECURITY_ENFORCED].size();
    }
}
