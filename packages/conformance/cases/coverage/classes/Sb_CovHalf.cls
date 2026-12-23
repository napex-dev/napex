// Coverage probe: a test that fails halfway (case coverage/Tst_CovFail).
public class Sb_CovHalf {
    public static Integer first() {
        return 1;
    }

    public static Integer second() {
        return 2;
    }

    public static Integer crash(Integer zero) {
        Integer a = 1;
        a = a / zero;
        return a;
    }
}
