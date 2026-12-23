@IsTest
private class InvoiceServiceTest {
    @IsTest
    static void addsVat() {
        Assert.areEqual(125.00, InvoiceService.withVat(100));
    }

    @IsTest
    static void roundsToCents() {
        Assert.areEqual(10.02, InvoiceService.withVat(8.012));
    }

    @IsTest
    static void paidInvoiceLeavesTheList() {
        Invoice__c invoice = new Invoice__c(Name = 'INV-1', Net__c = 100);
        insert invoice;
        Assert.areEqual(1, InvoiceService.openInvoices().size());

        InvoiceService.markPaid(invoice.Id);

        Assert.areEqual(0, InvoiceService.openInvoices().size());
    }
}
