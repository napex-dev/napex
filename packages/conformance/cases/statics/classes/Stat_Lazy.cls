public class Stat_Lazy {
    public static String loaded = trace('outer');

    public enum Mode { ONE, TWO }

    public class Item {
        public Integer v = 1;
    }

    public class Holder {
        public String seen = 'holder';
    }

    public interface Named {}

    static String trace(String what) {
        System.debug('init ' + what);
        return what;
    }
}
