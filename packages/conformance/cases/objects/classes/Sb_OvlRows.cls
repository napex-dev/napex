public class Sb_OvlRows {
    static List<SObject> rows = new List<SObject>();
    public static String take(List<SObject> l) { return 'sobjects'; }
    public static String take(List<Account> l) { return 'accounts'; }
    public class RowsException extends Exception {
        public String run() { return take(rows); }
    }
}
