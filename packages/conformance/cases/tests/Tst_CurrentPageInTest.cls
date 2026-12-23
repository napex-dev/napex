// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_CurrentPageInTest {
    @IsTest
    static void noPageSet() {
        List<String> out = new List<String>();
        PageReference a = System.currentPageReference();
        PageReference b = ApexPages.currentPage();
        out.add('currentPageReference ' + a);
        out.add('currentPage ' + b);
        try {
            out.add('param ' + System.currentPageReference().getParameters().get('startURL'));
        } catch (Exception e) {
            out.add('param ' + e.getTypeName() + ' ' + e.getMessage());
        }
        try {
            out.add('param2 ' + ApexPages.currentPage().getParameters().get('expid'));
        } catch (Exception e) {
            out.add('param2 ' + e.getTypeName() + ' ' + e.getMessage());
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void pageSet() {
        List<String> out = new List<String>();
        PageReference p = new PageReference('/apex/Sb_Page?startURL=%2Fhome');
        Test.setCurrentPage(p);
        out.add('same ' + (System.currentPageReference() === p) + ' ' + (ApexPages.currentPage() === p));
        out.add('param ' + ApexPages.currentPage().getParameters().get('startURL'));
        ApexPages.currentPage().getParameters().put('expid', 'e1');
        out.add('put visible ' + p.getParameters().get('expid'));
        Test.setCurrentPageReference(new PageReference('/apex/Sb_Page'));
        out.add('replaced ' + ApexPages.currentPage().getParameters().size());
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void messages() {
        List<String> out = new List<String>();
        out.add('hasMessages ' + ApexPages.hasMessages());
        ApexPages.addMessage(new ApexPages.Message(ApexPages.Severity.ERROR, 'bad'));
        out.add('after add ' + ApexPages.hasMessages() + ' ' + ApexPages.getMessages().size() + ' ' + ApexPages.getMessages()[0].getSummary());
        Assert.fail(String.join(out, ' | '));
    }
}
