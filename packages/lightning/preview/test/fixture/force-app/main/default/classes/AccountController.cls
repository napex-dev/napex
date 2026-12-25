public with sharing class AccountController {
    @AuraEnabled(cacheable=true)
    public static Account getAccount(Id accountId) {
        System.debug('getAccount ' + accountId);
        return [SELECT Id, Name, Industry, Phone FROM Account WHERE Id = :accountId];
    }

    @AuraEnabled(cacheable=true)
    public static List<Contact> getContacts(Id accountId) {
        return [SELECT Id, Name, Title FROM Contact WHERE AccountId = :accountId ORDER BY Name];
    }

    @AuraEnabled
    public static void rename(Id accountId, String name) {
        if (String.isBlank(name)) {
            throw new AuraHandledException('A name is needed');
        }
        update new Account(Id = accountId, Name = name);
        System.enqueueJob(new AccountAuditJob(accountId));
    }
}
