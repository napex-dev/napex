public with sharing class InvoiceService {
    public class InvoiceException extends Exception {}

    /** The amount to pay: the net amount with 25% VAT, in whole cents. */
    public static Decimal withVat(Decimal net) {
        return (net * 1.25).setScale(2, RoundingMode.HALF_UP);
    }

    @AuraEnabled(cacheable=true)
    public static List<Invoice__c> openInvoices() {
        return [SELECT Id, Name, Customer__c, Net__c, Due__c FROM Invoice__c WHERE Status__c = 'Open' ORDER BY Due__c];
    }

    @AuraEnabled
    public static void markPaid(Id invoiceId) {
        Invoice__c invoice = [SELECT Id, Status__c FROM Invoice__c WHERE Id = :invoiceId];
        if (invoice.Status__c == 'Paid') throw new InvoiceException('The invoice is already paid.');
        invoice.Status__c = 'Paid';
        update invoice;
    }
}
