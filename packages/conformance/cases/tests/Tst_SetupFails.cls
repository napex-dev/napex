@IsTest
private class Tst_SetupFails {
    @TestSetup
    static void makeData() {
        insert new Account();
    }

    @IsTest
    static void one() {
        System.assert(true);
    }

    @IsTest
    static void two() {
        System.assert(true);
    }
}
