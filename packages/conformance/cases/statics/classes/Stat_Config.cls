public class Stat_Config {
    public static String mode { get; set; }
    public static Integer reads = 0;
    public static String label {
        get {
            reads++;
            return 'mode:' + mode;
        }
    }
}
