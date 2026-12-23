// Coverage probe: fields, initializers, constructors, properties and inner types (case coverage/Tst_CovMembers).
public class Sb_CovMembers extends Sb_CovBase {
    public static Integer plainStatic;
    public static Integer setStatic = 1;
    public static final Integer CONSTANT = 2;
    public static final String TEXT =
        'text';
    public static List<Integer> spreadStatic = new List<Integer>{
        1,
        2
    };
    public Integer plain;
    public Integer set1 = 1;
    public final Integer set2 = 2,
        set3 = 3;
    public List<Integer> spread = new List<Integer>{
        CONSTANT
    };
    @TestVisible private Integer hidden = 4;
    @TestVisible
    private static Integer hiddenStatic;

    static {
        plainStatic = 5;
    }

    static
    {
        System.debug('static block');
    }

    {
        plain = 6;
    }

    public Sb_CovMembers() {
        this(1);
    }

    public Sb_CovMembers(Integer n) {
        super(n);
        plain = n;
    }

    public Sb_CovMembers(String s) {
        super();
    }

    public Sb_CovMembers(Boolean b)
    {
    }

    public Sb_CovMembers(Long never) {
        this('x');
    }

    public Sb_CovMembers(Decimal never) {
    }

    public Integer auto { get; set; }
    public static Integer autoStatic { get; private set; }
    public Integer neverRead { get; set; }
    public Integer autoSpread {
        get;
        set;
    }

    public Integer written {
        get {
            return auto;
        }
        set {
            auto = value;
        }
    }

    public Integer half
    {
        get
        {
            return 1;
        }
        set
        {
            auto = value;
        }
    }

    public Integer oneLine { get { return 1; } set { auto = value; } }

    public Integer lazy {
        get {
            if (lazy == null) {
                lazy = 1;
            }
            return lazy;
        }
        private set;
    }

    public override Integer overridden() {
        return super.overridden() + 1;
    }

    @TestVisible
    private Integer visible() {
        return hidden;
    }

    public void neverCalled() {
        plain = 0;
    }

    public void neverCalledEmpty() {}

    public void calledEmpty() {
    }

    public enum Size {
        SMALL,
        LARGE
    }

    public interface Named {
        String name();
    }

    public abstract class Shape implements Named {
        public abstract Integer sides();
        public virtual String name() {
            return 'shape';
        }
    }

    public class Square extends Shape {
        public Integer side = 1;
        public override Integer sides() {
            return 4;
        }
    }

    public class Unused {
        public Integer field = 1;
        public void method() {
            field = 2;
        }
    }
}
