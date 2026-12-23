// Coverage probe: a statement over lines that throws midway (case coverage/Tst_CovMidway).
public class Sb_CovMidway {
    public static void sum(Integer zero) {
        Integer a = 1 / zero +
            Math.abs(2) +
            Math.abs(3);
    }

    public static void literal(Integer zero) {
        List<Integer> l = new List<Integer>{
            1,
            1 / zero,
            2,
            Math.abs(3)
        };
    }

    public static void arguments(Integer zero) {
        Integer a = Math.max(
            1 / zero,
            Math.abs(2)
        );
    }

    public static void chain(Integer zero) {
        String s = String.valueOf(1 / zero)
            .trim()
            .toUpperCase();
    }

    public static void condition(Integer zero) {
        if (1 / zero > 0 ||
            zero > 0) {
            zero = 1;
        }
    }

    public static void calledArgument() {
        Integer a = Math.max(
            boom(),
            2
        );
    }

    public static Integer boom() {
        throw new CalloutException('boom');
    }
}
