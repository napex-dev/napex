// Coverage probe: which line an increment by 1 leaves uncovered, by what comes before it (case coverage/Tst_CovFolds).
public class Sb_CovFolds {
    public static void afterDeclaration() {
        Integer total = 0;
        total = total +
            1;
    }

    public static void addAfterDeclaration() {
        Integer total = 0;
        total +=
            1;
    }

    public static void afterCall() {
        Integer a = 0;
        Math.abs(a);
        a = a +
            1;
    }

    public static void afterAdd() {
        Integer a = 0;
        a += 5;
        a = a +
            1;
        a +=
            1;
    }

    public static void afterOtherDeclaration() {
        Integer a = 0;
        Integer b = 0;
        a = a +
            1;
        b +=
            1;
    }

    public static void parameter(Integer p) {
        p = p +
            1;
        p +=
            1;
    }

    public static void first(Integer p) {
        p +=
            1;
    }

    public static void usedLater() {
        Integer total = 0;
        total = total +
            1;
        total = Math.abs(total);
        List<Integer> numbers = new List<Integer>{ total };
    }
}
