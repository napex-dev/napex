// every element type
public class Sb_Mt_000 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Id[][] v0 = new Id[][]{}; Boolean[][] v1 = new Boolean[][]{}; Long[][] v2 = new Long[][]{}; Double[][] v3 = new Double[][]{}; Decimal[][] v4 = new Decimal[][]{}; Date[][] v5 = new Date[][]{}; Datetime[][] v6 = new Datetime[][]{}; Time[][] v7 = new Time[][]{}; Blob[][] v8 = new Blob[][]{}; Object[][] v9 = new Object[][]{}; SObject[][] v10 = new SObject[][]{}; Account[][] v11 = new Account[][]{}; Sb_Inner[][] v12 = new Sb_Inner[][]{}; Sb_Shape[][] v13 = new Sb_Shape[][]{}; Sb_Color[][] v14 = new Sb_Color[][]{}; Schema.SObjectType[][] v15 = new Schema.SObjectType[][]{}; System.Type[][] v16 = new System.Type[][]{};
    }
}
// next class
// generic sized
public class Sb_Mt_001 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Object x = new List<String>[2][];
    }
}
// next class
// map sized
public class Sb_Mt_002 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Object x = new Map<Id, String>[2][];
    }
}
// next class
// sized as argument
public class Sb_Mt_003 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        take(new String[2][]);
    }
}
// next class
// sized as second argument
public class Sb_Mt_004 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        String.join(new String[2][], ',');
    }
}
// next class
// sized in parentheses
public class Sb_Mt_005 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Object x = (new String[2][]);
    }
}
// next class
// sized in condition
public class Sb_Mt_006 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        if (new String[2][] == null) {}
    }
}
// next class
// sized in braces
public class Sb_Mt_007 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Object x = new Object[]{ new String[2][] };
    }
}
// next class
// sized as return value
public class Sb_Mt_008 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public Object run() {
        return new String[2][];
    }
}
// next class
// sized as field value
public class Sb_Mt_009 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public Object f = new String[2][];
}
// next class
// sized with spaces
public class Sb_Mt_010 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Object x = new String [ 2 ] [ ];
    }
}
// next class
// no braces as argument
public class Sb_Mt_011 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        take(new String[][]);
    }
}
// next class
// no braces then index
public class Sb_Mt_012 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Object x = new String[][][0];
    }
}
// next class
// parentheses in place of braces
public class Sb_Mt_013 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Object x = new String[][]();
    }
}
// next class
// spaced empty
public class Sb_Mt_014 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Object x = new String [ ] [ /* rows */ ] { };
    }
}
// next class
// object rows of strings
public class Sb_Mt_015 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Object[][] x = new Object[][]{ new String[]{} };
    }
}
// next class
// decimal rows of integers
public class Sb_Mt_016 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Decimal[][] x = new Decimal[][]{ new Integer[]{ 1 } };
    }
}
// next class
// record rows of accounts
public class Sb_Mt_017 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        SObject[][] x = new SObject[][]{ new Account[]{} };
    }
}
// next class
// account rows of records
public class Sb_Mt_018 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Account[][] x = new Account[][]{ new SObject[]{} };
    }
}
// next class
// rows too deep
public class Sb_Mt_019 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Object x = new String[][]{ new String[][]{} };
    }
}
// next class
// trailing comma
public class Sb_Mt_020 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Object x = new String[][]{ null, };
    }
}
// next class
// indexed size is an element
public class Sb_Mt_021 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        String x = new String[2][3];
    }
}
// next class
// indexed size is not a list
public class Sb_Mt_022 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        List<String> x = new String[2][3];
    }
}
// next class
// assigned through indexed size
public class Sb_Mt_023 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        new String[2][0] = 'a';
    }
}
// next class
// set of arrays
public class Sb_Mt_024 {
    public class Sb_Inner {}
    public interface Sb_Shape {}
    public enum Sb_Color { RED }
    void take(Object o) {}
    public void run() {
        Object x = new Set<String[][]>{ new String[][]{} };
    }
}
