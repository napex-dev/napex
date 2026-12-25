// Observations are reported through assertEquals so the recording carries them in the method's message.
@IsTest
private class Tst_UndoneEvents {
    private static String counts() {
        return 'dml ' + Limits.getDmlStatements() + ' ' + Limits.getDmlRows() + ' immediate ' + Limits.getPublishImmediateDml();
    }

    private static String work() {
        return counts() + ' queries ' + Limits.getQueries() + ' ' + Limits.getQueryRows() + ' sosl ' + Limits.getSoslQueries();
    }

    private static String delivered() {
        List<String> got = Evt_Undo.got;
        got.sort();
        return String.join(got, ', ');
    }

    private static void report(String counted) {
        String before = delivered();
        Test.getEventBus().deliver();
        System.assertEquals('', counted + '; before [' + before + '] delivered [' + delivered() + ']');
    }

    private static String refused(SObject row) {
        try {
            insert as system row;
            return 'saved ';
        } catch (DmlException e) {
            return '';
        }
    }

    @IsTest
    static void saved() {
        insert as system new Account(Name = 'Sbev good');
        report(counts());
    }

    @IsTest
    static void refusedByAddError() {
        report(refused(new Account(Name = 'Sbev bad')) + counts());
    }

    @IsTest
    static void refusedByTriggerException() {
        report(refused(new Account(Name = 'Sbev boom')) + counts());
    }

    @IsTest
    static void refusedInAfterTrigger() {
        report(refused(new Account(Name = 'Sbev late')) + counts());
    }

    @IsTest
    static void partialWithARowTriedAgain() {
        Database.insert(new List<Account>{ new Account(Name = 'Sbev good'), new Account(Name = 'Sbev bad') }, false, AccessLevel.SYSTEM_MODE);
        report(counts());
    }

    @IsTest
    static void partialWithEveryRowRefused() {
        Database.insert(new Account(Name = 'Sbev bad'), false, AccessLevel.SYSTEM_MODE);
        report(counts());
    }

    @IsTest
    static void listOfTypesAllOrNone() {
        String seen = '';
        try {
            insert as system new List<SObject>{ new Account(Name = 'Sbev good'), new Contact(LastName = 'Sbev bad') };
        } catch (DmlException e) {
            seen = counts();
        }
        report(seen);
    }

    @IsTest
    static void listOfTypesPartial() {
        Database.insert(new List<SObject>{ new Account(Name = 'Sbev good'), new Contact(LastName = 'Sbev bad') }, false, AccessLevel.SYSTEM_MODE);
        report(counts());
    }

    @IsTest
    static void publishedBeforeTheRefusedDml() {
        Evt_Undo.publish('Sbev earlier');
        report(refused(new Account(Name = 'Sbev bad')) + counts());
    }

    @IsTest
    static void refusedNestedInASavedOne() {
        report(refused(new Account(Name = 'Sbev outer')) + counts());
    }

    @IsTest
    static void refusedThenStopTest() {
        Test.startTest();
        refused(new Account(Name = 'Sbev bad'));
        String seen = counts();
        Test.stopTest();
        System.assertEquals('', seen + '; delivered [' + delivered() + ']');
    }

    @IsTest
    static void rolledBack() {
        Savepoint sp = Database.setSavepoint();
        Evt_Undo.publish('Sbev direct');
        Database.rollback(sp);
        report(counts());
    }

    @IsTest
    static void rolledBackDml() {
        Savepoint sp = Database.setSavepoint();
        insert as system new Account(Name = 'Sbev good');
        Database.rollback(sp);
        report(counts());
    }

    @IsTest
    static void rolledBackInsideATrigger() {
        insert as system new Account(Name = 'Sbev rolled');
        report(counts());
    }

    @IsTest
    static void rolledBackThenStopTest() {
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        Evt_Undo.publish('Sbev direct');
        Database.rollback(sp);
        String seen = counts();
        Test.stopTest();
        System.assertEquals('', seen + '; delivered [' + delivered() + ']');
    }

    @IsTest
    static void refusedConversion() {
        Lead lead = new Lead(LastName = 'Sbev lead', Company = 'Sbev company');
        insert as system lead;
        Database.LeadConvert lc = new Database.LeadConvert();
        lc.setLeadId(lead.Id);
        lc.setDoNotCreateOpportunity(true);
        lc.setConvertedStatus([SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1].MasterLabel);
        Database.LeadConvertResult r = Database.convertLead(lc, false);
        report(r.isSuccess() + ' immediate ' + Limits.getPublishImmediateDml());
    }

    @IsTest
    static void savedAfterTriggerWork() {
        insert as system new Account(Name = 'Sbev work good');
        report(work());
    }

    @IsTest
    static void refusedAfterTriggerWork() {
        report(refused(new Account(Name = 'Sbev work bad')) + work());
    }

    @IsTest
    static void partialAfterTriggerWork() {
        Database.insert(new List<Account>{ new Account(Name = 'Sbev work good'), new Account(Name = 'Sbev work bad') }, false, AccessLevel.SYSTEM_MODE);
        report(work());
    }

    @IsTest
    static void refusedAfterEarlierWork() {
        insert as system new Account(Name = 'Sbev work good');
        report(refused(new Account(Name = 'Sbev work bad')) + work());
    }
}
