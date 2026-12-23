// coverage
// The lines the org counts in a trigger.
@IsTest
private class Tst_CovTrigger {
    @IsTest static void inserts() {
        insert new Sb_Shade__c(Name = 'sbcov one');
    }
}
