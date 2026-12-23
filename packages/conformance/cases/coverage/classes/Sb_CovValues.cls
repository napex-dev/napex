// Coverage probe: constant fields, constant expressions and properties (case coverage/Tst_CovValues).
public class Sb_CovValues {
    public static final Integer I = 1;
    public static final String S = 's';
    public static final Boolean B = true;
    public static final Decimal D = 1.5;
    public static final Long L = 5L;
    public static final Double X = 1.5d;
    public static final Integer NOTHING = null;
    public static final String NO_TEXT = null;
    public static final String JOINED = 'a' + 'b';
    public static final Integer SUM = 1 + 2;
    public static final String MADE = String.valueOf(1);
    public static final Sb_CovColor HUE = Sb_CovColor.RED;
    public static final List<String> NAMES = new List<String>{ 'n' };
    public static String loose = 'loose';
    public final String own = 'own';
    public String mine = 'mine';
    public static final transient String SKIPPED = 'skipped';
    final static String REVERSED = 'reversed';
    public static final String COPY = S;

    public static void concat(String s) {
        final String local = 'local';
        String a = s + 'b'
            + s;
        String b = 'x'
            + 'y'
            + s;
        String c = s +
            'a' +
            'b' +
            s;
        String d = s +
            1;
        String e = String.join(
            new List<String>{ 'a' },
            'lit');
        String f = 'x' + 'y' +
            'z';
        String g = s
            + S;
        Integer h = 2
            * 3;
        String i = (
            'p'
        );
        String j =
            'q';
        s =
            'r';
        String k = s.replace(
            'a',
            'b');
        Boolean m = !
            true;
        String n = 'a' + 1
            + 'b';
        String o = '1' +
            1;
    }

    public static void queries(String name) {
        List<Account> a =
        [
            SELECT Id
            FROM Account
            WHERE Name = :name
            AND Name != :String.valueOf(1)
            LIMIT
            :1
        ];
        List<Account> b = Database.query(
            'SELECT Id ' +
            'FROM Account ' +
            'LIMIT 1');
        insert new Account(
            Name = 'Sb_Cov values');
    }

    public static void odds(List<Integer> l, Account a) {
        Integer x = l
            [
            0
            ];
        Object o = (
            Object
            ) x;
        Boolean b = o
            instanceof
            Integer;
        List<Integer> m = new
            List<Integer>
            (
            );
        a
            .Name
            =
            'y';
        String n = a
            .Name;
        x++;
        x +=
            x;
    }

    public Integer unused {
        get {
            return 1;
        }
        set {
            mine = 'set';
        }
    }

    public Integer readOnly {
        get {
            return 1;
        }
        set {
            mine = 'set';
        }
    }

    public Integer writeOnly {
        get {
            return 1;
        }
        set {
            mine = 'set';
        }
    }

    public Integer setOnly { get; set; }

    public static void properties() {
        Sb_CovValues v = new Sb_CovValues();
        Integer r = v.readOnly;
        v.writeOnly = 1;
        v.setOnly = 1;
    }
}
