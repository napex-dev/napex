// Coverage probe: how statements map to lines (cases coverage/Tst_CovLines).
public class Sb_CovLines {
    public static void declarations() {
        Integer a;
        Integer b = 1;
        Integer c, d;
        Integer e,
            f = 2,
            g;
        final Integer h = 3;
        String
            s;
        String t
            = 'x';
        Integer u =
            4;
    }

    public static Integer sameLine() {
        Integer a = 1; Integer b = 2; a += b;
        a++; b++;
        return a + b;
    }

    public static void debugOnly() {
        System.debug('alone');
        system.DEBUG(LoggingLevel.ERROR, 'alone with a level');
        System.debug(
            'over ' +
            String.valueOf(1));
        Integer a = 1; System.debug(a);
        System.debug(a); a++;
        System.debug(a); System.debug(a);
        System.assert(true);
        System.assertEquals(1,
            1);
    }

    public static void punctuation() {
        Integer a = 1;
        if (a > 0)
        {
            a++;
        }
        if (a > 0) {
            a++; }
    }

    public static void spread() {
        Integer total = 0;
        total = total +
            1;
        total = Math.abs(
            total
        );
        total = Math.max(
            total,
            2
        );
        total =
            total
            +
            total
            ;
        total += 1
            ;
        List<Integer> numbers = new List<Integer>{
            1,
            2,
            total
        };
        Map<String, Integer> byName = new Map<String, Integer>{
            'a' => 1,
            'b' => numbers.size()
        };
        Sb_Shade__c shade = new Sb_Shade__c(
            Name = 'x'
        );
        String chain = 'abc'
            .toUpperCase()
            .substring(1)
            .toLowerCase();
        List<Account> accounts = [
            SELECT Id,
                Name
            FROM Account
            WHERE Name = :chain
            LIMIT 1
        ];
        Integer counted =
            [SELECT COUNT()
             FROM Account];
    }

    public static void constants() {
        String s = 'Hello'
            + ' World!';
        Integer i = 1 +
            2 +
            3;
        Boolean b = true
            && false;
        String t = 'a'
            + s
            + 'b'
            + 'c';
        Integer j = -
            1;
        Object o = (Object)
            null;
        String u = null;
        List<String> words = new List<String>{
            'one',
            'two',
            null,
            true ? 'three'
                : 'four'
        };
        String v = String.join(
            words,
            ','
        );
    }

    public static Integer returns(Integer n) {
        if (n == 0) {
            return
                0;
        }
        if (n == 1) {
            return n
                + 1;
        }
        return (
            n
        );
    }

    public static void bare(Boolean stop) {
        if (stop) {
            return;
        }
        return
        ;
    }

    public static Integer
        multiLineSignature(
            Integer a,
            Integer b
        )
    {
        return a + b;
    }

    public static void oneLiner() { Integer a = 1; }

    public static void emptyOneLiner() {}

    public static void empty()
    {
    }

    public static void onlyDebug() {
        System.debug('nothing that counts');
    }

    public static Integer braceAndCode() { Integer a = 1;
        return a; }

    public static void never() {
        Integer a = 1;
        System.debug(a);
    }
}
