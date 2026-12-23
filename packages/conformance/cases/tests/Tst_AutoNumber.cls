/** Auto numbers in tests: a test method counts from where @TestSetup started, not where it ended, and a rolled-back insert still uses a number up. */
@IsTest
private class Tst_AutoNumber {
    @TestSetup
    static void seed() {
        insert new List<Sb_Auto__c>{ new Sb_Auto__c(Name = 'setup0'), new Sb_Auto__c(Name = 'setup1'), new Sb_Auto__c(Name = 'setup2') };
    }

    static Integer numberOf(String name) {
        return Integer.valueOf([SELECT Plain__c FROM Sb_Auto__c WHERE Name = :name].Plain__c);
    }

    static void add(String name) {
        insert new Sb_Auto__c(Name = name);
    }

    @IsTest
    static void aMethodRepeatsSetupNumbers() {
        add('mine0');
        add('mine1');
        Assert.areEqual(0, numberOf('mine0') - numberOf('setup0'), 'first');
        Assert.areEqual(0, numberOf('mine1') - numberOf('setup1'), 'second');
    }

    @IsTest
    static void bSecondMethodRepeatsThemToo() {
        Test.startTest();
        add('mine0');
        Test.stopTest();
        add('mine1');
        Assert.areEqual(0, numberOf('mine0') - numberOf('setup0'), 'first');
        Assert.areEqual(1, numberOf('mine1') - numberOf('mine0'), 'after stopTest');
    }

    @IsTest
    static void cRolledBackInsertUsesItsNumber() {
        add('mine0');
        Savepoint sp = Database.setSavepoint();
        add('rolled');
        Database.rollback(sp);
        add('mine1');
        Assert.areEqual(2, numberOf('mine1') - numberOf('mine0'));
    }
}
