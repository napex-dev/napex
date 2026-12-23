// Coverage probe: keywords on their own lines, and operands alone on a line (case coverage/Tst_CovWords).
public class Sb_CovWords {
    public static void loops(Integer n) {
        Integer i = 0;
        while (
            i < n
        ) {
            i++;
        }
        while
            (i < 0)
        {
            i++;
        }
        for
            (Integer x : new List<Integer>{ 1 })
        {
            i += x;
        }
        for
            (
            Integer j = 0;
            j < 1;
            j++
        ) {
        }
        do
        {
            i++;
        }
        while
            (
            i < 0
        );
        for (;
            i < 0;
        ) {
            i++;
        }
        for (;;
        ) {
            break;
        }
    }

    public static void branches(Boolean t, Boolean f) {
        Integer i = 0;
        if
            (f) {
            i = 1;
        } else
        if (
            f) {
            i = 2;
        }
        else if (
            f) {
            i = 3;
        }
        if (t)
            if (
                f
            ) {
                i = 4;
            }
        while (i < 0)
            if (
                t
            ) i++;
        switch on
            i
        {
            when
                0
            {
            }
        }
        switch on i {
            when 1, 2,
                0,
                3 {
                i = 9;
            }
        }
        try {
            throw
                new CalloutException
                ('x');
        } catch
            (Exception e)
        {
        }
        finally
        {
            i = 10;
        }
    }

    public static void operands(Integer x, Integer y, String s) {
        Integer a = x +
            1;
        a = x -
            1;
        a = x *
            2;
        a = x /
            2;
        a = x +
            y;
        a = 1 +
            x;
        a = x + y +
            100000;
        Boolean b = x ==
            1;
        b = x >
            0;
        b = x <=
            0;
        b = s !=
            'a';
        b = x !=
            null;
        Decimal d = x +
            1.5;
        String t = s +
            'z';
        a = Math.abs(x) +
            1;
        a += x +
            1;
        a +=
            1;
        a -=
            1;
        a = x + (
            1
        );
    }

    public static void names(List<Integer> l) {
        Integer a = Math.abs
            (1);
        a
            = a;
        String s = String.valueOf(a)
            .length()
            +
            'x';
        Integer b = l.get
            (0);
        System.debug
            (a);
        insert
            new Account(Name = 'Sb_Cov words');
        List<Account> found = [SELECT Id FROM Account LIMIT 1];
        delete
            found;
    }

    public Integer part =
        1;
    public static Integer whole
        =
        2;
    private static final String PAIR = 'p', TWIN
        = 't';
    @TestVisible static final String SEEN = 'seen';
    static final String CHOSEN = true ? 'a' : 'b';
    static final String LOWERED = 'A'.toLowerCase();
    static final Id NO_ID = null;
    static final String WRAPPED = ('w');

    public static void build() {
        Sb_CovWords w = new Sb_CovWords();
        Integer n = whole;
    }
}
