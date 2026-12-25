public class Sb_S88 {
    public static List<String> seen = new List<String>();

    public static String masked(String text) {
        return text == null ? null : text.replaceAll('\\ba[0-9A-Za-z]{14}([A-Z0-9]{3})?\\b', '<custom>').replaceAll('\\b(001|003|005|006|00E|00G|00Q|500|701|00T)[0-9A-Za-z]{12}([A-Z0-9]{3})?\\b', '<$1>');
    }

    public static String why(List<Database.Error> errors) {
        String out = '';
        for (Database.Error e : errors) out += ' [' + e.getStatusCode() + ' | ' + masked(e.getMessage()) + ' | ' + e.getFields() + ']';
        return out;
    }

    public static String saved(Database.SaveResult r) {
        return r.isSuccess() + why(r.getErrors());
    }

    public static String thrown(Exception e) {
        return e.getTypeName() + ': ' + masked(e.getMessage());
    }

    public static String inserted(SObject row) {
        try { return saved(Database.insert(row, false)); } catch (Exception e) { return thrown(e); }
    }

    public static String updated(SObject row) {
        try { return saved(Database.update(row, false)); } catch (Exception e) { return thrown(e); }
    }
}
