// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_PageHeadersCookies {
    @IsTest
    static void noPageSet() {
        List<String> out = new List<String>();
        out.add('page ' + ApexPages.currentPage());
        try {
            out.add('headers ' + ApexPages.currentPage().getHeaders());
        } catch (Exception e) {
            out.add('headers ' + e.getTypeName() + ' ' + e.getMessage());
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void currentPageHeaders() {
        List<String> out = new List<String>();
        PageReference p = new PageReference('/apex/Sb_Page');
        Test.setCurrentPage(p);
        out.add('before ' + ApexPages.currentPage().getHeaders());
        ApexPages.currentPage().getHeaders().put('True-Client-IP', ' 192.0.2.44 ');
        out.add('through current [' + System.currentPageReference().getHeaders().get('True-Client-IP') + ']');
        out.add('through held [' + p.getHeaders().get('true-client-ip') + ']');
        Test.setCurrentPage(Page.Sb_Page);
        out.add('next page ' + ApexPages.currentPage().getHeaders());
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void currentPageCookies() {
        List<String> out = new List<String>();
        Test.setCurrentPage(new PageReference('/apex/Sb_Page'));
        out.add('before ' + ApexPages.currentPage().getCookies());
        ApexPages.currentPage().setCookies(new Cookie[]{ new Cookie('counter', '1', null, -1, true) });
        Cookie c = ApexPages.currentPage().getCookies().get('counter');
        out.add('keys ' + ApexPages.currentPage().getCookies().keySet());
        out.add('value ' + (c == null ? 'null' : c.getValue()));
        out.add('headers ' + ApexPages.currentPage().getHeaders());
        Assert.fail(String.join(out, ' | '));
    }
}
