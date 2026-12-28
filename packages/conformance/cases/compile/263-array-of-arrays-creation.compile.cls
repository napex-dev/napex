// empty
public class Sb_Md_000 {
    public void run() {
        Object x = new String[][]{};
    }
}
// next class
// empty three dimensions
public class Sb_Md_001 {
    public void run() {
        Object x = new Integer[][][]{};
    }
}
// next class
// sized outer
public class Sb_Md_002 {
    public void run() {
        Object x = new String[2][];
    }
}
// next class
// sized outer three dimensions
public class Sb_Md_003 {
    public void run() {
        Object x = new String[2][][];
    }
}
// next class
// sized both
public class Sb_Md_004 {
    public void run() {
        Object x = new String[2][3];
    }
}
// next class
// sized inner
public class Sb_Md_005 {
    public void run() {
        Object x = new String[][2];
    }
}
// next class
// no size and no braces
public class Sb_Md_006 {
    public void run() {
        Object x = new String[][];
    }
}
// next class
// sized with braces
public class Sb_Md_007 {
    public void run() {
        Object x = new String[2][]{};
    }
}
// next class
// nested creations and null
public class Sb_Md_008 {
    public void run() {
        Object x = new String[][]{ new String[]{ 'a' }, null };
    }
}
// next class
// string element
public class Sb_Md_009 {
    public void run() {
        Object x = new String[][]{ 'a' };
    }
}
// next class
// other list element
public class Sb_Md_010 {
    public void run() {
        Object x = new String[][]{ new Integer[]{ 1 } };
    }
}
// next class
// nested braces
public class Sb_Md_011 {
    public void run() {
        Object x = new String[][]{ { 'a' } };
    }
}
// next class
// assigned to one dimension
public class Sb_Md_012 {
    public void run() {
        String[] x = new String[][]{};
    }
}
// next class
// assigned to another element
public class Sb_Md_013 {
    public void run() {
        Integer[][] x = new String[2][];
    }
}
// next class
// assigned to list of list
public class Sb_Md_014 {
    public void run() {
        List<List<String>> x = new String[2][];
    }
}
// next class
// indexed after braces
public class Sb_Md_015 {
    public void run() {
        List<String> x = new String[][]{}[0];
    }
}
// next class
// negative literal
public class Sb_Md_016 {
    public void run() {
        Object x = new String[-1][];
    }
}
// next class
// null literal
public class Sb_Md_017 {
    public void run() {
        Object x = new String[null][];
    }
}
// next class
// string size
public class Sb_Md_018 {
    public void run() {
        Object x = new String['a'][];
    }
}
// next class
// long size
public class Sb_Md_019 {
    public void run() {
        Object x = new String[2L][];
    }
}
// next class
// unknown element
public class Sb_Md_020 {
    public void run() {
        Object x = new Sb_NoSuch[][]{};
    }
}
