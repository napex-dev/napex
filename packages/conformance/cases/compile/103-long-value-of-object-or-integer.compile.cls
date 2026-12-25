// Which arguments Long.valueOf takes.
public class Sb_LongOfObject {
    Long take(Object o) {
        return Long.valueOf(o);
    }
}
// next class
public class Sb_LongOfInteger {
    Long take(Integer i) {
        return Long.valueOf(i);
    }
}
// next class
public class Sb_LongOfString {
    Long take(String s) {
        return Long.valueOf(s);
    }
}
