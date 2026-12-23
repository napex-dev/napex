public class Sb_NiShapes {
    public class ArgsOnly {
        public ArgsOnly(Integer i) {}
    }

    public class ArgsAndNone {
        public String made;
        public ArgsAndNone() { made = 'none'; }
        public ArgsAndNone(Integer i) { made = 'int'; }
    }

    public class PrivateNone {
        private PrivateNone() {}
    }

    public class NoneDeclared {
    }

    public abstract class Shape {
    }

    public interface Named {
    }

    public enum Colour { RED }

    public virtual class Base {
        public Base(Integer i) {}
    }

    public class Child extends Base {
        public Child(String s) { super(1); }
    }
}
