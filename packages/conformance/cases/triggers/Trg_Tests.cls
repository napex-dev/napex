@IsTest
private class Trg_Tests {
    @IsTest
    static void beforeInsertChangesAreSaved() {
        Trg_Handler.mode = 'note';
        Sb_Trig__c r = new Sb_Trig__c(Code__c = 'A');
        insert r;
        System.assertEquals('set before insert', [SELECT Note__c FROM Sb_Trig__c WHERE Id = :r.Id].Note__c);
        System.assertEquals(2, Trg_Handler.runs);
    }

    @IsTest
    static void uncaughtInTrigger() {
        Trg_Handler.mode = 'npe';
        insert new Sb_Trig__c(Code__c = 'A');
    }

    @IsTest
    static void addErrorFailsTheTest() {
        Trg_Handler.mode = 'reject';
        insert new Sb_Trig__c(Code__c = 'A', Count__c = -1);
    }
}
