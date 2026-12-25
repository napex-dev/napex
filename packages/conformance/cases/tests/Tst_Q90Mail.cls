@IsTest
private class Tst_Q90Mail {
    @IsTest
    static void seenByTriggers() {
        try {
            insert as system new Sb_Nest__c(Code__c = 'Q90', Mail__c = '  MiXed.Nest@Example.COM  ');
            System.assert(false, 'no trigger');
        } catch (DmlException e) {
            System.assertEquals('', e.getDmlMessage(0));
        }
    }
}
