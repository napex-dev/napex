@IsTest
private class Tst_RefusedListJobs {
    private static String counted() {
        return 'counted ' + Limits.getQueueableJobs() + ' ' + Limits.getFutureCalls();
    }

    private static String after() {
        List<String> ran = Sb_JobRefusal.ran;
        ran.sort();
        Integer accounts = [SELECT COUNT() FROM Account WHERE Name LIKE 'Sbuv%'];
        Integer contacts = [SELECT COUNT() FROM Contact WHERE LastName LIKE 'Sbuv%'];
        return String.join(ran, ', ') + ' | enqueued ' + Limits.getQueueableJobs() + ' ' + Limits.getFutureCalls() + ' | rows ' + accounts + ' ' + contacts;
    }

    private static List<SObject> accountThenBadContact() {
        return new List<SObject>{ new Account(Name = 'Sbuv acc'), new Contact(LastName = 'Sbuv bad') };
    }

    @IsTest
    static void allOrNone() {
        String seen = '';
        Test.startTest();
        try {
            insert as system accountThenBadContact();
        } catch (DmlException e) {
            seen = counted();
        }
        Test.stopTest();
        System.assertEquals('', seen + '; ' + after());
    }

    @IsTest
    static void partial() {
        Test.startTest();
        List<Database.SaveResult> results = Database.insert(accountThenBadContact(), false, AccessLevel.SYSTEM_MODE);
        String seen = results[0].isSuccess() + ' ' + results[1].isSuccess() + ' ' + counted();
        Test.stopTest();
        System.assertEquals('', seen + '; ' + after());
    }

    @IsTest
    static void partialWithARowTriedAgain() {
        Test.startTest();
        Database.insert(new List<SObject>{ new Account(Name = 'Sbuv acc'), new Contact(LastName = 'Sbuv good'), new Contact(LastName = 'Sbuv bad') }, false, AccessLevel.SYSTEM_MODE);
        String seen = counted();
        Test.stopTest();
        System.assertEquals('', seen + '; ' + after());
    }

    @IsTest
    static void partialRefusedTypeFirst() {
        Test.startTest();
        Database.insert(new List<SObject>{ new Contact(LastName = 'Sbuv bad'), new Account(Name = 'Sbuv acc') }, false, AccessLevel.SYSTEM_MODE);
        String seen = counted();
        Test.stopTest();
        System.assertEquals('', seen + '; ' + after());
    }

    @IsTest
    static void allOrNoneAfterEarlierJobs() {
        String seen = '';
        Test.startTest();
        System.enqueueJob(new Sb_JobRefusal('queueable before'));
        Sb_JobRefusal.later('future before');
        try {
            insert as system accountThenBadContact();
        } catch (DmlException e) {
            seen = counted();
        }
        Test.stopTest();
        System.assertEquals('', seen + '; ' + after());
    }
}
