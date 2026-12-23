@IsTest
private class Tst_ApexPagesMessages {
    // The anonymous Apex of the org refuses ApexPages.hasMessages (a FinalException); a test is tried one call at a time.
    @IsTest
    static void hasMessagesPlain() {
        System.assertEquals('shown by the failure', String.valueOf(ApexPages.hasMessages()));
    }

    @IsTest
    static void hasMessagesOfSeverityWithNone() {
        System.assertEquals('shown by the failure', String.valueOf(ApexPages.hasMessages(ApexPages.Severity.ERROR)));
    }

    @IsTest
    static void hasMessagesOfSeverityAfterAdd() {
        ApexPages.addMessage(new ApexPages.Message(ApexPages.Severity.WARNING, 'careful'));
        System.assertEquals('shown by the failure', ApexPages.hasMessages(ApexPages.Severity.WARNING) + ' ' + ApexPages.hasMessages(ApexPages.Severity.ERROR) + ' ' + ApexPages.hasMessages());
    }

    @IsTest
    static void getMessagesCount() {
        ApexPages.addMessage(new ApexPages.Message(ApexPages.Severity.WARNING, 'careful'));
        System.assertEquals('shown by the failure', String.valueOf(ApexPages.getMessages().size()));
    }
}
