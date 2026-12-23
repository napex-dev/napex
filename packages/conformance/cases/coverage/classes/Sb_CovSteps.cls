// Coverage probe: a literal the compiler folds into the instruction before it, so that its line never runs (case coverage/Tst_CovSteps).
public class Sb_CovSteps {
    Integer field = 0;
    static Integer shared = 0;

    public static void steps(Integer p) {
        Integer a = 0;
        a +=
            1;
        a +=
            5;
        a = a +
            1;
        a = a +
            5;
        a = 1 +
            a;
        a = p +
            1;
        a -=
            1;
        a = a -
            1;
        a *=
            2;
        p +=
            1;
        shared +=
            1;
        Sb_CovSteps s = new Sb_CovSteps();
        s.field +=
            1;
        List<Integer> l = new List<Integer>{ 0 };
        l[0] +=
            1;
        Long n = 0;
        n +=
            1;
        Decimal d = 0;
        d +=
            1;
        String t = '';
        t +=
            'x';
    }

    public static void compared(String s) {
        Boolean b = s ==
            null;
        b = s !=
            null;
        b = null ==
            s;
        b = s
            == null;
        if (s !=
            null) {
            b = true;
        }
    }
}
