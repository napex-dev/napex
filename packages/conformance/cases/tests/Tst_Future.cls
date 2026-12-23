@IsTest
private class Tst_Future {
    static Boolean flag = false;

    @future
    static void make(String name) {
        flag = true;
        insert new Account(Name = name);
    }

    @future
    static void markFuture() {
        insert new Account(Name = 'isFuture ' + System.isFuture() + ' isQueueable ' + System.isQueueable() + ' isBatch ' + System.isBatch());
    }

    @future
    static void callsFuture() {
        make('nested');
    }

    @future
    static void boom() {
        Integer x = 1 / 0;
    }

    static Integer count(String name) {
        return [SELECT COUNT() FROM Account WHERE Name = :name];
    }

    @IsTest
    static void runsAtStopTest() {
        Test.startTest();
        make('a');
        System.assertEquals(0, count('a'), 'not yet');
        Test.stopTest();
        System.assertEquals(1, count('a'), 'after stopTest');
    }

    @IsTest
    static void queuedBeforeStartTest() {
        make('b');
        Test.startTest();
        System.assertEquals(0, count('b'), 'not at startTest');
        Test.stopTest();
        System.assertEquals(1, count('b'), 'after stopTest');
    }

    @IsTest
    static void stopTestWithoutStartTest() {
        make('c');
        Test.stopTest();
        System.assertEquals(1, count('c'));
    }

    @IsTest
    static void notRunWithoutStopTest() {
        make('d');
        System.assertEquals(0, count('d'));
    }

    @IsTest
    static void throwsWithoutStopTest() {
        boom();
    }

    @IsTest
    static void throwsAtStopTest() {
        Test.startTest();
        boom();
        Test.stopTest();
    }

    @IsTest
    static void catchAtStopTest() {
        Test.startTest();
        boom();
        try {
            Test.stopTest();
            System.assert(false, 'stopTest did not throw');
        } catch (MathException e) {
            System.assertEquals('Divide by 0', e.getMessage());
        }
    }

    @IsTest
    static void staticsAfterStopTest() {
        Test.startTest();
        make('e');
        Test.stopTest();
        System.assertEquals(true, flag, 'flag set by the future');
    }

    @IsTest
    static void contextFlags() {
        System.assertEquals(true, Test.isRunningTest());
        System.assertEquals(false, System.isFuture());
        Test.startTest();
        markFuture();
        Test.stopTest();
        System.assertEquals(1, count('isFuture true isQueueable false isBatch false'));
    }

    @IsTest
    static void futureFromFuture() {
        Test.startTest();
        callsFuture();
        Test.stopTest();
    }

    @IsTest
    static void startTestTwice() {
        Test.startTest();
        Test.startTest();
    }

    @IsTest
    static void stopTestTwice() {
        Test.startTest();
        Test.stopTest();
        Test.stopTest();
    }

    @IsTest
    static void queuedAfterStopTest() {
        Test.startTest();
        Test.stopTest();
        make('f');
        System.assertEquals(0, count('f'));
    }

    @IsTest
    static void order() {
        Test.startTest();
        make('1');
        make('2');
        make('3');
        Test.stopTest();
        List<Account> rows = [SELECT Name FROM Account ORDER BY Id];
        System.assertEquals('1 2 3', rows[0].Name + ' ' + rows[1].Name + ' ' + rows[2].Name);
    }
}
