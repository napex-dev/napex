// coverage
// Code a future method and a queueable job run at Test.stopTest is covered.
@IsTest
private class Tst_CovAsync {
    @IsTest static void jobs() {
        Test.startTest();
        Sb_CovAsync.start();
        Test.stopTest();
    }
}
