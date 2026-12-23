// Coverage probe: try, throw, statements that throw, DML and runAs (case coverage/Tst_CovThrow).
public class Sb_CovThrow {
    public class RefusedException extends Exception {
    }

    public static void quiet() {
        Integer a = 0;
        try {
            a = 1;
        } catch (Exception e) {
            a = 2;
        } finally {
            a = 3;
        }
        try
        {
            a = 1;
        }
        catch (MathException e)
        {
        }
        finally
        {
        }
    }

    public static void caught() {
        Integer a = 0;
        try {
            a = 1;
            throw new RefusedException('no');
        } catch (MathException e) {
            a = 2;
        } catch (RefusedException e) {
            a = 3;
        } catch (Exception e) {
            a = 4;
        } finally {
            a = 5;
        }
        try { a = 1 / 0; } catch (Exception e) { a = 6; }
        try { a = 1; } catch (Exception e) { a = 7; }
    }

    public static void statementThrows() {
        Integer zero = 0;
        try {
            Integer a = 1;
            Integer b = a / zero;
            Integer c = 3;
        } catch (Exception e) {
        }
        try {
            Integer a = Math.abs(1) +
                Math.abs(
                    1 / zero
                ) +
                Math.abs(2);
        } catch (Exception e) {
        }
        try {
            zero = 1; zero = zero / 0; zero = 2;
        } catch (Exception e) {
        }
    }

    public static void calls() {
        try {
            Integer x = 1;
            x = outer(
                x
            );
            x = 2;
        } catch (Exception e) {
        }
    }

    private static Integer outer(Integer x) {
        inner();
        return x;
    }

    private static void inner() {
        throw new RefusedException(
            'deep ' +
            String.valueOf(1)
        );
    }

    public static void throwsOut() {
        Integer a = 1;
        inner();
        a = 2;
    }

    public static void dml() {
        Account a = new Account(Name = 'Sb_Cov dml');
        insert a;
        a.Name = 'Sb_Cov dml 2';
        update
            a;
        upsert a;
        delete a;
        undelete a;
        Database.insert(
            new List<Account>(),
            false
        );
        User me = [SELECT Id FROM User WHERE Id = :UserInfo.getUserId()];
        System.runAs(me) {
            a.Name = 'Sb_Cov dml 3';
            update a;
        }
        System.runAs(me)
        {
        }
        try {
            insert new Contact();
            a.Name = 'not reached';
        } catch (DmlException e) {
        }
    }
}
