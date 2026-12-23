@IsTest
private class Tst_B3_TestData {
    @IsTest
    static void setCreatedDate() {
        Account a = new Account(Name = 'old');
        insert a;
        Datetime stamp = Datetime.newInstanceGmt(2020, 1, 2, 3, 4, 5);
        Test.setCreatedDate(a.Id, stamp);
        Account r = [SELECT CreatedDate, LastModifiedDate FROM Account WHERE Id = :a.Id];
        System.assertEquals(stamp, r.CreatedDate);
        System.assertEquals(1, [SELECT COUNT() FROM Account WHERE CreatedDate = :stamp]);
        System.assertEquals(0, [SELECT COUNT() FROM Account WHERE CreatedDate > :stamp]);
    }

    @IsTest
    static void setCreatedDateOnChildAndFuture() {
        Sb_Parent__c p = new Sb_Parent__c(Name = 'p');
        insert p;
        Test.setCreatedDate(p.Id, Datetime.newInstanceGmt(2031, 1, 1));
        System.assertEquals(2031, [SELECT CreatedDate FROM Sb_Parent__c WHERE Id = :p.Id].CreatedDate.yearGmt());
    }

    @IsTest
    static void setCreatedDateBadId() {
        try {
            Test.setCreatedDate('001000000000000AAA', Datetime.now());
            System.assert(false, 'no exception');
        } catch (Exception e) {
            System.assertEquals('System.NoDataFoundException The sObject with the ID 001000000000000AAA isn’t part of this transaction. Provide the ID of an sObject that this test method created.', e.getTypeName() + ' ' + e.getMessage());
        }
    }

    @IsTest
    static void setCreatedDateNull() {
        try {
            Test.setCreatedDate(null, Datetime.now());
            System.assert(false, 'no exception');
        } catch (Exception e) {
            System.assertEquals('System.InvalidParameterValueException Provide the ID of a test-context sObject as the first parameter for setCreatedDate().', e.getTypeName() + ' ' + e.getMessage());
        }
    }

    @IsTest
    static void setCreatedDateNullDate() {
        Account a = new Account(Name = 'x');
        insert a;
        try {
            Test.setCreatedDate(a.Id, null);
            System.assert(false, 'no exception');
        } catch (Exception e) {
            System.assertEquals('System.InvalidParameterValueException Provide a DateTime value as the second parameter for setCreatedDate().', e.getTypeName() + ' ' + e.getMessage());
        }
    }
}
