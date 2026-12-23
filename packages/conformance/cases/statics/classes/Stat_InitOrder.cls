public class Stat_InitOrder {
    public static Integer first = trace('first', 1);
    public static Integer second;

    static {
        System.debug('static block, first=' + first);
        second = 20;
    }

    public static Integer third = trace('third', second + 1);

    static Integer trace(String name, Integer v) {
        System.debug('init ' + name);
        return v;
    }

    public static Integer touch() {
        return third;
    }
}
