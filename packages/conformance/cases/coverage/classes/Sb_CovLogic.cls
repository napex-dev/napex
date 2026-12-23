// Coverage probe: operands of && and ||, ternaries and ?? over lines (case coverage/Tst_CovLogic).
public class Sb_CovLogic {
    public static Boolean orAllFalse(Boolean f) {
        Boolean x = f
            || f
            || f;
        return x;
    }

    public static Boolean orSecondTrue(Boolean f, Boolean t) {
        Boolean x = f
            || t
            || f;
        return x;
    }

    public static Boolean andAllTrue(Boolean t) {
        Boolean x = t
            && t
            && t;
        return x;
    }

    public static Boolean andLastFalse(Boolean t, Boolean f) {
        Boolean x = t &&
            t &&
            f;
        return x;
    }

    public static void orOfCalls(Integer n) {
        if (yes(n) == false ||
            yes(n) == false ||
            yes(n)) {
            n = 1;
        }
    }

    public static void andOfCalls(Integer n) {
        if (yes(n)
            && yes(n)
            && yes(n)) {
            n = 1;
        }
    }

    public static void comparisons(Integer n) {
        if (n == 1 ||
            n == 2) {
            n = 1;
        }
        if (n != 0
            && n != 5) {
            n = 1;
        }
        Boolean b = (n > 0 &&
            n < 10) || (n > 20
            && n < 30);
    }

    public static Boolean returned(Boolean t) {
        while (t
            && !t) {
        }
        return t
            && t;
    }

    public static Boolean yes(Integer n) {
        return true;
    }

    public static void ternaryFalse(Integer n) {
        String a = n > 100
            ? 'p'
            : 'n';
        String b = n > 100
            ? String.valueOf(n)
            : String.valueOf(-n);
        String c = n < 100
            ? String.valueOf(n)
            : String.valueOf(-n);
        String d = false
            ? 'never'
            : 'always';
        String e = n > 100
            ? String.valueOf(
                n
            )
            : null;
    }
}
