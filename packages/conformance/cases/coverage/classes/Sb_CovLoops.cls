// Coverage probe: loops, break and continue (case coverage/Tst_CovLoops).
public class Sb_CovLoops {
    public static Integer counted(Integer n) {
        Integer sum = 0;
        for (Integer i = 0; i < n; i++) {
            sum += i;
        }
        for (Integer i = 0;
            i < n;
            i++)
        {
            sum += i;
        }
        for (
            Integer i = 0, j = 1;
            i < n;
            i++
        ) sum += j;
        Integer k = 0;
        for (; k < n;) {
            k++;
        }
        for (;;) {
            break;
        }
        for (Integer i = 0; i < 0; i++) {
            sum += i;
        }
        for (Integer i = 0; i < n; i++) {}
        return sum;
    }

    public static void each(List<Integer> numbers) {
        Integer sum = 0;
        for (Integer x : numbers) {
            sum += x;
        }
        for (Integer x
            : numbers)
            sum += x;
        for (
            Integer x :
            new List<Integer>()
        ) {
            sum += x;
        }
        for (Account a : [SELECT Id FROM Account LIMIT 1]) {
            sum++;
        }
        for (List<Account> page : [
            SELECT Id
            FROM Account
            LIMIT 1
        ]) {
            sum++;
        }
    }

    public static void whiles(Integer n) {
        Integer i = 0;
        while (i < n) {
            i++;
        }
        while (i < 0)
            i++;
        while (i
            < n + 2) {
            i++;
        }
        do {
            i++;
        } while (i < n + 5);
        do
        {
            i++;
        }
        while (
            i < n + 7
        );
        do { i++; } while (i < n + 8);
    }

    public static Integer jumps() {
        Integer sum = 0;
        for (Integer i = 0; i < 10; i++) {
            if (i == 1) {
                continue;
            }
            if (i == 3) {
                break;
            }
            if (i == 100) {
                continue;
            }
            sum += i;
        }
        while (true) {
            break
            ;
        }
        return sum;
    }

    public static void dead() {
        Integer i = 0;
        while (i > 0) {
            break;
        }
        for (Integer x : new List<Integer>()) {
            continue;
        }
    }
}
