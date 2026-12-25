public class Sb_OvlShapes {
    public virtual class Base {}
    public class Sb_OvlShape extends Base {}
    public static String take(Base b) { return 'base'; }
    public static String take(Sb_OvlShape s) { return 'inner'; }
}
