// The org runs no after-save flow's "Run Asynchronously" path or scheduled path in a test: the record of such a path is not there after Test.stopTest (the spec says it is: the recording wins, docs/explanation/design/principles.md).
@IsTest
private class Tst_FlowAsync {
    static Integer tasks(String prefix, String name) {
        return [SELECT COUNT() FROM Task WHERE Subject = :(prefix + ':' + name)];
    }

    @IsTest
    static void asyncPathNotVisibleAtStopTest() {
        Test.startTest();
        insert new Sb_Async__c(Name = 'a');
        System.assertEquals(1, tasks('now', 'a'), 'immediate path');
        System.assertEquals(0, tasks('async', 'a'), 'async path before stopTest');
        System.assertEquals(0, Limits.getQueueableJobs());
        Test.stopTest();
        System.assertEquals(0, tasks('async', 'a'), 'async path after stopTest');
        System.assertEquals(1, tasks('now', 'a'));
        System.assertEquals(0, [SELECT COUNT() FROM AsyncApexJob]);
    }

    @IsTest
    static void scheduledPathNeverRuns() {
        Test.startTest();
        insert new Sb_Async__c(Name = 'b');
        Test.stopTest();
        System.assertEquals(0, tasks('later', 'b'), 'scheduled path');
    }

    @IsTest
    static void severalRecords() {
        Test.startTest();
        insert new List<Sb_Async__c>{ new Sb_Async__c(Name = 'c1'), new Sb_Async__c(Name = 'c2'), new Sb_Async__c(Name = 'c3') };
        Test.stopTest();
        System.assertEquals(3, [SELECT COUNT() FROM Task WHERE Subject LIKE 'now:c%']);
        System.assertEquals(0, [SELECT COUNT() FROM Task WHERE Subject LIKE 'async:c%']);
    }

    @IsTest
    static void withoutStopTest() {
        insert new Sb_Async__c(Name = 'f');
        System.assertEquals(1, tasks('now', 'f'));
        System.assertEquals(0, tasks('async', 'f'));
    }
}
