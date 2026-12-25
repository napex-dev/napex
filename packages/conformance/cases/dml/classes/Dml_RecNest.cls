public class Dml_RecNest {
    public static Boolean done = false;
    public static Id original;

    public static String masked(String message, Id held) {
        return message.replace(String.valueOf(held).substring(0, 15), 'the row');
    }

    public static void resave(Id target, String note) {
        try {
            update new Sb_Rec__c(Id = target, Note__c = note);
            Dml_RecTrace.log.add('nested ' + note + ' saved');
        } catch (DmlException e) {
            Dml_RecTrace.log.add('nested ' + note + ' ' + e.getDmlStatusCode(0) + ' ' + masked(e.getDmlMessage(0), target));
        }
    }
}
