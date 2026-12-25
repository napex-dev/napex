// Coverage probe: forms spread over lines that no other class has (case coverage/Tst_Cov90).
public class Sb_Cov90 {
    public Integer readByTheDescribe
    {
        get;
        set;
    }

    public static void increments(Integer p) {
        Integer a = 0;
        a
        ++
        ;
        --
        a;
        p++
        ;
        List<Integer> l = new List<Integer>{ 0 };
        l
        [0]
        ++;
    }

    public static void emptyDo() {
        Integer i = 0;
        do
        {
        }
        while (
            i++ < 1
        );
        do {
        } while (i++ < 3);
    }

    public static void continues() {
        for (Integer i = 0; i < 2; i++) {
            continue
            ;
        }
        for (Integer i = 0; i < 2; i++) {
            break
            ;
        }
    }

    public static void casts(Object o) {
        String s = (
            String
        )
            o;
        Object b =
            (Object)
            s;
        Boolean isString =
            o
            instanceof
            String;
    }

    public static void searches() {
        String term = 'abc';
        Integer size = 5;
        List<List<SObject>> found = [
            FIND
                :term
            IN ALL FIELDS
            RETURNING
                Account(Id LIMIT
                    :size)
        ];
    }

    public static void typed(SObject record) {
        switch on record {
            when
            Account
            a
            {
                String s = a.Name;
            }
            when Contact
                c {
                String s = c.LastName;
            }
            when else {
                String s = 'none';
            }
        }
    }
}
