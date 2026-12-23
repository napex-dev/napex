@IsTest
private class Tst_ApexPagesAddMessages {
    class SbFailException extends Exception {}

    static String seen() {
        List<String> out = new List<String>();
        for (ApexPages.Message m : ApexPages.getMessages()) out.add(m.getSeverity() + ': ' + m.getSummary());
        return String.join(out, ' | ');
    }

    @IsTest
    static void plainException() {
        ApexPages.addMessages(new SbFailException('first problem'));
        System.assertEquals('ERROR: first problem', seen());
    }

    @IsTest
    static void customMessageIsSummary() {
        ApexPages.addMessages(new NullPointerException());
        System.assertEquals('ERROR: ', seen());
    }

    @IsTest
    static void dmlExceptionOneMessagePerRow() {
        try {
            insert new List<Sb_Rule__c>{ new Sb_Rule__c(), new Sb_Rule__c() };
            System.assert(false, 'the insert should fail');
        } catch (DmlException e) {
            ApexPages.addMessages(e);
        }
        System.assertEquals('x', seen());
    }

    @IsTest
    static void dmlExceptionRowCount() {
        try {
            insert new List<Sb_Rule__c>{ new Sb_Rule__c(), new Sb_Rule__c() };
        } catch (DmlException e) {
            System.assertEquals('x', e.getNumDml() + ' ' + e.getDmlMessage(0));
        }
    }

    @IsTest
    static void dmlExceptionDifferentRows() {
        try {
            insert new List<Sb_Rule__c>{ new Sb_Rule__c(), new Sb_Rule__c(Req__c = 'a') };
        } catch (DmlException e) {
            ApexPages.addMessages(e);
            System.assertEquals('x', e.getNumDml() + ' ' + seen());
        }
    }

    @IsTest
    static void twoCalls() {
        ApexPages.addMessages(new SbFailException('a'));
        ApexPages.addMessages(new SbFailException('b'));
        System.assertEquals('ERROR: a | ERROR: b', seen());
        System.assert(ApexPages.hasMessages(ApexPages.Severity.ERROR));
    }

    @IsTest
    static void nullException() {
        ApexPages.addMessages(null);
        System.assertEquals('', seen());
    }
}
