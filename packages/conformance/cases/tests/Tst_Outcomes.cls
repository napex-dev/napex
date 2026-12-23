@IsTest
private class Tst_Outcomes {
    @IsTest
    static void passes() {
        System.assertEquals(2, 1 + 1);
    }

    @IsTest
    static void assertEqualsFails() {
        Integer x = 1;
        System.assertEquals(2, x, 'x should be two');
    }

    @IsTest
    static void assertFails() {
        System.assert(false);
    }

    @IsTest
    static void throwsUncaught() {
        List<Integer> xs = new List<Integer>();
        Integer y = xs[3];
    }

    static testMethod void legacyKeyword() {
        System.assertEquals('a', 'a');
    }

    static void notATest() {
        System.assert(false, 'helpers do not run');
    }

    @IsTest
    static void failsInHelper() {
        helper(3);
    }

    static void helper(Integer n) {
        System.assertEquals(0, n);
    }

    @IsTest
    static void customException() {
        throw new BoomException('boom');
    }

    @IsTest
    static void failureMessageWithId() {
        Account a = new Account(Name = 'Acme');
        insert a;
        System.assertEquals(null, a.Id);
    }

    @IsTest
    static void assertCannotBeCaught() {
        try {
            System.assert(false, 'caught');
        } catch (Exception e) {
            System.assertEquals('Assertion Failed: caught', e.getMessage());
        }
    }

    class BoomException extends Exception {}
}
