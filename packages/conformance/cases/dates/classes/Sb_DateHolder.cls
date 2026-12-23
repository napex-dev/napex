public class Sb_DateHolder {
    public Datetime held;
    public Sb_DateHolder(Datetime d, Boolean flag) {
        this.held = (Datetime) check(d);
    }
    private static Object check(Object o) {
        return o;
    }
    public static Datetime viaReturn(Date d) {
        return d;
    }
    public static Object describe(Datetime d) {
        return d;
    }
}
