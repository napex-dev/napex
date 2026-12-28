// array of arrays sized places: say what the case shows, then one class after each line "// next class".
// a condition of a ternary
public class Sb_Mp_000 {
    public void run() {
        Object x = new String[2][] == null ? 1 : 2;
    }
}
// next class
// the first branch of a ternary
public class Sb_Mp_001 {
    public void run() {
        Object x = true ? new String[2][] : null;
    }
}
// next class
// the second branch of a ternary
public class Sb_Mp_002 {
    public void run() {
        Object x = true ? null : new String[2][];
    }
}
// next class
// before ==
public class Sb_Mp_003 {
    public void run() {
        Boolean x = new String[2][] == null;
    }
}
// next class
// after ==
public class Sb_Mp_004 {
    public void run() {
        Boolean x = null == new String[2][];
    }
}
// next class
// before !=
public class Sb_Mp_005 {
    public void run() {
        Boolean x = new String[2][] != null;
    }
}
// next class
// a cast
public class Sb_Mp_006 {
    public void run() {
        Object x = (Object) new String[2][];
    }
}
// next class
// a cast with braces
public class Sb_Mp_007 {
    public void run() {
        Object x = (Object) new String[2][]{};
    }
}
// next class
// a map value
public class Sb_Mp_008 {
    public void run() {
        Map<String, Object> x = new Map<String, Object>{ 'a' => new String[2][] };
    }
}
// next class
// a map key
public class Sb_Mp_009 {
    public void run() {
        Map<Object, String> x = new Map<Object, String>{ new String[2][] => 'a' };
    }
}
// next class
// a sum
public class Sb_Mp_010 {
    public void run() {
        Object x = 'a' + new String[2][];
    }
}
// next class
// or
public class Sb_Mp_011 {
    public void run() {
        Boolean x = false || new String[2][] == null;
    }
}
// next class
// a null coalescing
public class Sb_Mp_012 {
    public void run() {
        Object x = new String[2][] ?? null;
    }
}
// next class
// instanceof
public class Sb_Mp_013 {
    public void run() {
        Boolean x = new String[2][] instanceof Object;
    }
}
// next class
// a member of the creation
public class Sb_Mp_014 {
    public void run() {
        Integer x = new String[2][].size();
    }
}
// next class
// an index of the creation
public class Sb_Mp_015 {
    public void run() {
        Object x = new String[2][][0];
    }
}
// next class
// an assignment
public class Sb_Mp_016 {
    public void run() {
        Object x; x = new String[2][];
    }
}
// next class
// an if condition
public class Sb_Mp_017 {
    public void run() {
        if (new String[2][] == null) {}
    }
}
// next class
// a while condition
public class Sb_Mp_018 {
    public void run() {
        while (new String[2][] == null) {}
    }
}
// next class
// a for-each
public class Sb_Mp_019 {
    public void run() {
        for (Object x : new String[2][]) {}
    }
}
// next class
// a for init
public class Sb_Mp_020 {
    public void run() {
        for (Object x = new String[2][]; x == null;) {}
    }
}
// next class
// a throw
public class Sb_Mp_021 {
    public void run() {
        throw new String[2][];
    }
}
// next class
// an index
public class Sb_Mp_022 {
    public void run() {
        Object[] a = new Object[1]; Object x = a[new String[2][].size()];
    }
}
// next class
// a ternary in parentheses
public class Sb_Mp_023 {
    public void run() {
        Object x = (true ? new String[2][] : null);
    }
}
// next class
// a ternary as an argument
public class Sb_Mp_024 {
    public void run() {
        System.debug(true ? new String[2][] : null);
    }
}
// next class
// an assignment in an argument
public class Sb_Mp_025 {
    public void run() {
        Object x; System.debug(x = new String[2][]);
    }
}
// next class
// a statement of its own
public class Sb_Mp_026 {
    public void run() {
        new String[2][];
    }
}
