@IsTest
private class Tst_Data {
    @IsTest
    static void startsEmpty() {
        System.assertEquals(0, [SELECT COUNT() FROM Account]);
        insert new Account(Name = 'Only here');
    }

    @IsTest
    static void doesNotSeeOtherMethods() {
        System.assertEquals(0, [SELECT COUNT() FROM Account WHERE Name = 'Only here']);
    }

    @IsTest
    static void dmlFailure() {
        insert new Contact();
    }
}
