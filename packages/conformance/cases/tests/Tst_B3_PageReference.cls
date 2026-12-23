@IsTest
private class Tst_B3_PageReference {
    @IsTest
    static void currentPage() {
        PageReference p = new PageReference('/apex/Sb_Page?id=001000000000000AAA&mode=edit');
        Test.setCurrentPage(p);
        System.assertEquals('/apex/Sb_Page?id=001000000000000AAA&mode=edit', System.currentPageReference().getUrl());
        System.assertEquals('edit', ApexPages.currentPage().getParameters().get('mode'));
        System.assertEquals('001000000000000AAA', System.currentPageReference().getParameters().get('id'));
        Test.setCurrentPage(Page.Sb_Page);
        System.assertEquals('/apex/sb_page', ApexPages.currentPage().getUrl());
    }
}
