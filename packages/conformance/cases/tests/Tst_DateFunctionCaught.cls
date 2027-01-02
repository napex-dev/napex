// The same errors in a test method, behind a filter and through a catch of QueryException by name.
@IsTest
private class Tst_DateFunctionCaught {
    static void ask(String soql) {
        try {
            Database.query(soql);
        } catch (QueryException e) {
            Assert.fail('caught ' + e.getMessage());
        }
    }

    @IsTest
    static void orderUngroupedFiltered() {
        ask('SELECT Name FROM Sb_Hist__c WHERE Name LIKE \'Sb%\' ORDER BY CALENDAR_MONTH(Date__c)');
    }

    @IsTest
    static void orderUngroupedInSystemMode() {
        ask('SELECT Id FROM Sb_Hist__c WITH SYSTEM_MODE ORDER BY CALENDAR_MONTH(Date__c)');
    }

    @IsTest
    static void selectUngrouped() {
        ask('SELECT CALENDAR_MONTH(Date__c) FROM Sb_Hist__c');
    }
}
