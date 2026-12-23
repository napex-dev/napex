@IsTest
private class Tst_ApexPagesMessageDetail {
    static String report() {
        List<String> out = new List<String>();
        for (ApexPages.Message m : ApexPages.getMessages()) out.add(m.getSeverity() + '|' + m.getSummary() + '|' + m.getDetail() + '|' + m.getComponentLabel());
        return String.join(out, ' ;; ');
    }

    @IsTest
    static void twoArguments() {
        ApexPages.addMessage(new ApexPages.Message(ApexPages.Severity.WARNING, 'summary only'));
        System.assertEquals('x', report());
    }

    @IsTest
    static void threeArguments() {
        ApexPages.addMessage(new ApexPages.Message(ApexPages.Severity.ERROR, 'the summary', 'the detail'));
        System.assertEquals('x', report());
    }

    @IsTest
    static void nullSummaryAndDetail() {
        ApexPages.addMessage(new ApexPages.Message(ApexPages.Severity.INFO, null));
        ApexPages.addMessage(new ApexPages.Message(ApexPages.Severity.INFO, 's', null));
        System.assertEquals('x', report());
    }

    @IsTest
    static void nullSeverity() {
        ApexPages.Message m = new ApexPages.Message(null, 's');
        System.assertEquals('x', '' + m.getSeverity());
    }

    @IsTest
    static void printed() {
        System.assertEquals('x', '' + new ApexPages.Message(ApexPages.Severity.ERROR, 'the summary', 'the detail'));
    }
}
