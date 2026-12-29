public class Sb_DcTwiceIterable {
    static void f(Iterable<Integer> x) {}
    static void f(Iterable<Object> x) {}
}

// next class
public class Sb_DcTwiceIterator {
    static void f(Iterator<Integer> x) {}
    static void f(Iterator<Object> x) {}
}

// next class
public class Sb_DcTwiceList {
    static void f(List<Integer> x) {}
    static void f(List<Object> x) {}
}

// next class
public class Sb_DcTwiceSet {
    static void f(Set<Integer> x) {}
    static void f(Set<Object> x) {}
}

// next class
public class Sb_DcTwiceMap {
    static void f(Map<Id, String> x) {}
    static void f(Map<Id, Object> x) {}
}

// next class
public class Sb_DcTwiceEqual {
    static void same(String x) {}
    static void same(String y) {}
}

// next class
public class Sb_DcTwiceStatic {
    static void f(String x) {}
    void f(String x) {}
}

// next class
public class Sb_DcTwiceReturn {
    String f() { return null; }
    Integer f() { return 1; }
}

// next class
public class Sb_DcTwiceConstructor {
    public Sb_DcTwiceConstructor(String x) {}
    public Sb_DcTwiceConstructor(String y) {}
}

// next class
public class Sb_DcTwiceListConstructor {
    public Sb_DcTwiceListConstructor(List<Integer> x) {}
    public Sb_DcTwiceListConstructor(List<Object> x) {}
}

// next class
public class Sb_DcNotTwice {
    static void f(List<Integer> x) {}
    static void f(Set<Integer> x) {}
    static void f(Iterable<Integer> x) {}
    static void g(String x) {}
    static void g(Id x) {}
}

// next class
// apiVersion: 57.0
public class Sb_DcToString57 {
    public interface Has {
        String toString();
        void verify(Object value);
    }
    public class Impl implements Has {
        public void verify(Object value) {}
    }
}

// next class
// apiVersion: 57.0
public class Sb_DcEquals57 {
    public interface Has {
        Boolean equals(Object other);
        void verify(Object value);
    }
    public class Impl implements Has {
        public void verify(Object value) {}
    }
}

// next class
// apiVersion: 57.0
public class Sb_DcHashCode57 {
    public interface Has {
        Integer hashCode();
        void verify(Object value);
    }
    public class Impl implements Has {
        public void verify(Object value) {}
    }
}

// next class
// apiVersion: 68.0
public class Sb_DcToString68 {
    public interface Has {
        String toString();
        void verify(Object value);
    }
    public class Impl implements Has {
        public void verify(Object value) {}
    }
}

// next class
// apiVersion: 68.0
public class Sb_DcEquals68 {
    public interface Has {
        Boolean equals(Object other);
        void verify(Object value);
    }
    public class Impl implements Has {
        public void verify(Object value) {}
    }
}

// next class
// apiVersion: 68.0
public class Sb_DcHashCode68 {
    public interface Has {
        Integer hashCode();
        void verify(Object value);
    }
    public class Impl implements Has {
        public void verify(Object value) {}
    }
}

// next class
// apiVersion: 56.0
public class Sb_DcForwardStatic56 {
    private static final Integer HEX_BASE = HEX_CHARACTERS.length();
    private static final String HEX_CHARACTERS = '0123456789abcdef';
}

// next class
// apiVersion: 56.0
public class Sb_DcForwardInstance56 {
    private final Integer HEX_BASE = HEX_CHARACTERS.length();
    private final String HEX_CHARACTERS = '0123456789abcdef';
}

// next class
// apiVersion: 68.0
public class Sb_DcForwardStatic68 {
    private static final Integer HEX_BASE = HEX_CHARACTERS.length();
    private static final String HEX_CHARACTERS = '0123456789abcdef';
}

// next class
// apiVersion: 68.0
public class Sb_DcForwardInstance68 {
    private final Integer HEX_BASE = HEX_CHARACTERS.length();
    private final String HEX_CHARACTERS = '0123456789abcdef';
}

// next class
public class Sb_DcTwoParents {
    public interface A {}
    public interface B {}
    public interface C extends A, B {}
}

// next class
public class Sb_DcTwoGetters {
    public Integer x {
        get;
        get;
    }
}

// next class
public class Sb_DcTwoSetters {
    public Integer x {
        set;
        set;
    }
}

// next class
public class Sb_DcTwoGetterBodies {
    public Integer x {
        get { return 1; }
        get;
    }
}

// next class
public class Sb_DcContext0 {
    void f() { System.TriggerContext c; }
}

// next class
public class Sb_DcContext1 {
    void f() { TriggerContext c; }
}

// next class
public class Sb_DcContext2 {
    void f() { System.TriggerContext.retries(); }
}

// next class
public class Sb_DcContext3 {
    void f() { Object a = TriggerContext.retries; }
}

// next class
public class Sb_DcContext4 {
    void f(System.TriggerContext c) { Object a = c.retries; }
}

// next class
public class Sb_DcContext5 {
    void f(System.TriggerContext c) { Object a = c.lastError; }
}

// next class
public class Sb_DcContext6 {
    void f(System.TriggerContext c) { c.retries(); }
}

// next class
public class Sb_DcContext7 {
    void f(System.TriggerContext c) { c.getResumeCheckpoint(); }
}

// next class
public class Sb_DcContext8 {
    void f(System.TriggerContext c) { c.setResumeCheckpoint('1'); }
}

// next class
public class Sb_DcContext9 {
    void f() { TriggerContext.currentContext(); }
}

// next class
public class Sb_DcContext10 {
    void f() { System.TriggerContext.currentContext(); }
}

// next class
public class Sb_DcContext11 {
    void f() { Object a = new System.TriggerContext(); }
}

// next class
public class Sb_DcContext12 {
    void f() { EventBus.TriggerContext c = EventBus.TriggerContext.currentContext(); System.TriggerContext d = c; }
}

// next class
public class Sb_DcContext13 {
    void f() { EventBus.TriggerContext c = EventBus.TriggerContext.currentContext(); Integer a = c.retries; String s = c.lastError; }
}

// next class
public class Sb_DcContext14 {
    void f(TriggerContext c) { Integer a = c.retries; }
}

// next class
public class Sb_DcContext15 {
    void f(System.TriggerContext c) { Integer a = c.hashCode(); String s = c.toString(); }
}
