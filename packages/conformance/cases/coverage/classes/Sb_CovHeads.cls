// Coverage probe: braces on their own lines, headers over lines and when values (case coverage/Tst_CovHeads).
public class Sb_CovHeads {
    public static void loops(List<Integer> none, List<Integer> some) {
        Integer i = 0;
        while (i < 1)
        {
            i++;
        }
        while (i < 0)
        {
            i++;
        }
        for (Integer x : none)
        {
            i += x;
        }
        for (Integer x : some)
        {
            i += x;
        }
        for (Integer j = 0; j < 0; j++)
        {
            i++;
        }
        for (Integer x : none) {
            i += x;
        }
        for (
            Integer x
            :
            some
        )
        {
            i += x;
        }
        for (Account a : [
            SELECT Id
            FROM Account
            LIMIT 0
        ])
        {
            i++;
        }
        while (
            i < 0
        ) {
            i++;
        }
    }

    public static void ifs(Boolean t, Boolean f) {
        Integer i = 0;
        if (
            t
        ) {
            i = 1;
        }
        if (f) {
            i = 2;
        } else if (
            f
        ) {
            i = 3;
        } else
            if (t) {
                i = 4;
            }
        if (
            !
            f
        ) i = 5;
    }

    public static void catches(Integer zero) {
        try {
            zero = 1 / zero;
        }
        catch (Exception e)
        {
        }
        try {
            zero = 1 / zero;
        } catch (Exception e)
        {
            zero = 0;
        }
        try
        {
            zero = 1;
        } finally {
        }
    }

    public static String first(Integer n) {
        switch on n {
            when null {
                return 'null';
            }
            when 1 {
                return 'one';
            }
            when 2, 3 {
                return 'few';
            }
            when
            4 {
                return 'four';
            }
            when else {
                return 'many';
            }
        }
    }

    public static void
        modifiers() {
    }

    public
    static
    void
    stacked
    (
    )
    {
    }
}
