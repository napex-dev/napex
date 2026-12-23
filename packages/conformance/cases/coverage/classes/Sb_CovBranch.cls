// Coverage probe: branches, taken and not (case coverage/Tst_CovBranches).
public class Sb_CovBranch {
    public static Integer braced(Integer n) {
        Integer r = 0;
        if (n == 1) {
            r = 1;
        } else if (n == 2) {
            r = 2;
        } else {
            r = 3;
        }
        if (n == 9) {
            r = 9;
        }
        else if (n == 8) {
            r = 8;
        }
        else
        {
            r = 7;
        }
        return r;
    }

    public static Integer bare(Integer n) {
        Integer r = 0;
        if (n == 1)
            r = 1;
        else if (n == 2)
            r = 2;
        else
            r = 3;
        if (n == 9) r = 9; else r = 7;
        if (n == 9) r = 9;
        if (n == 9) r = 9;
        else r = 6;
        if (n == 9)
            System.debug('never');
        if (n == 9) { System.debug('never'); }
        if (n == 9)
        {
        }
        if (n == 1) {
        } else {
        }
        return r;
    }

    public static Boolean conditions(Integer n) {
        if (n > 0
            && n < 10
            && String.valueOf(n) != null) {
            n++;
        }
        if (n > 100 ||
            n < -100 ||
            n == 1) {
            n++;
        }
        Boolean b = n > 100
            && n < 200;
        b = n < 100
            || n > 200;
        b = (
            n == 1
        ) && (
            n == 2
        );
        return b;
    }

    public static String ternaries(Integer n) {
        String a = n > 0 ? 'p' : 'n';
        String b = n > 0
            ? 'p'
            : 'n';
        String c = n > 0 ?
            String.valueOf(n) :
            String.valueOf(-n);
        String d = null;
        String e = d
            ?? 'fallback';
        String f = a
            ?? String.valueOf(n);
        Integer len = d
            ?.length();
        return a + b + c + e + f + len;
    }

    public static String onNumber(Integer n) {
        String r;
        switch on n {
            when 1 {
                r = 'one';
            }
            when 2,
                3
            {
                r = 'few';
            }
            when 4 {
            }
            when null {
                r = 'null';
            }
            when else {
                r = 'many';
            }
        }
        return r;
    }

    public static String onColor(Sb_CovColor c) {
        switch on c
        {
            when RED { return 'r'; }
            when GREEN {
                return 'g';
            }
        }
        return 'other';
    }

    public static String onRecord(SObject record) {
        switch on record {
            when Account a {
                return a.Name;
            }
            when Contact c {
                return c.LastName;
            }
            when else {
                return null;
            }
        }
    }

    public static String onCall(String s) {
        switch on s
            .toLowerCase() {
            when 'a' {
                return 'A';
            }
        }
        return null;
    }
}
