@IsTest
private class Tst_Setup {
    static Integer counter = 0;

    @TestSetup
    static void makeData() {
        counter = 5;
        insert new List<Account>{ new Account(Name = 'A'), new Account(Name = 'B') };
    }

    @IsTest
    static void seesSetupData() {
        System.assertEquals(2, [SELECT COUNT() FROM Account]);
        System.assertEquals(0, counter, 'statics start fresh');
    }

    @IsTest
    static void deletesOne() {
        delete [SELECT Id FROM Account WHERE Name = 'A'];
        insert new Account(Name = 'C');
        System.assertEquals(2, [SELECT COUNT() FROM Account]);
    }

    @IsTest
    static void insertsMore() {
        insert new Account(Name = 'D');
        System.assertEquals(3, [SELECT COUNT() FROM Account]);
        Account b = [SELECT Name FROM Account WHERE Name = 'B'];
        System.assertEquals('B', b.Name);
    }

    @IsTest
    static void changesSetupRecord() {
        Account a = [SELECT Id, Name FROM Account WHERE Name = 'A'];
        a.Name = 'Z';
        update a;
        System.assertEquals(1, [SELECT COUNT() FROM Account WHERE Name = 'Z']);
    }

    @IsTest
    static void setupRecordUnchanged() {
        System.assertEquals(0, [SELECT COUNT() FROM Account WHERE Name = 'Z']);
        counter++;
        System.assertEquals(1, counter);
    }
}
