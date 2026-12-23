@IsTest
private class Tst_TestUninstall {
    @IsTest
    static void runsTheHandlerAtOnce() {
        Test.testUninstall(new Sb_Uninstaller());
        System.assertEquals('true true', Sb_Uninstaller.seen);
        System.assertEquals(1, [SELECT COUNT() FROM Account WHERE Name = 'Sb uninstalled']);
        System.assertEquals(1, Limits.getDmlStatements(), 'dml');
    }

    @IsTest
    static void nullHandler() {
        Test.testUninstall(null);
    }
}
